import type { EntityManager } from 'typeorm';
import { CompanyConfigVersion } from '../company-config/config-version.entity.js';
import {
  configSchema,
  type CompanyConfig,
} from '../company-config/config.schema.js';
import { LocalCredential } from '../identity/local-credential.entity.js';
import { hashPassword } from '../identity/passwords.js';
import { User } from '../identity/user.entity.js';
import { CompanyMembership } from '../memberships/membership.entity.js';
import { keepOneAdmin } from '../memberships/people.service.js';
import { Company } from './company.entity.js';

/*
 * Operator work. These run on the migration connection, never behind an HTTP route.
 * Each step only adds what is missing, so a repeat never overwrites what someone edited.
 */
export interface Account {
  email: string;
  name: string;
  org?: string;
  phone?: string;
  /** Without one the person chooses it through "Forgot password". */
  password?: string;
}

export async function ensureAccount(em: EntityManager, account: Account) {
  const users = em.getRepository(User);
  const email = account.email.trim().toLowerCase();
  const found = await users.findOneBy({ email });
  if (found) return { id: found.id, created: false };
  const id = crypto.randomUUID();
  await users.insert({
    id,
    authSubject: id,
    email,
    name: account.name,
    org: account.org ?? '',
    phone: account.phone ?? '',
  });
  if (account.password)
    await em.getRepository(LocalCredential).insert({
      userId: id,
      passwordHash: await hashPassword(account.password),
    });
  return { id, created: true };
}

export async function ensureMember(
  em: EntityManager,
  companyId: string,
  userId: string,
  role: 'admin' | 'reviewer',
) {
  const members = em.getRepository(CompanyMembership);
  if (await members.existsBy({ companyId, userId })) return false;
  await members.insert({ companyId, userId, role });
  return true;
}

/*
 * Registration does not prove that the person owns the address, so an account that was never
 * staff may belong to anyone. Only the mailbox may open it once it gets rights over a company.
 */
async function dropUnprovenAccess(em: EntityManager, userId: string) {
  if ((await em.getRepository(CompanyMembership).countBy({ userId })) > 1)
    return false;
  await em.getRepository(LocalCredential).delete({ userId });
  await em.query(
    'UPDATE sessions SET revoked_at = now() WHERE user_id = $1 AND revoked_at IS NULL',
    [userId],
  );
  return true;
}

export interface CompanyInput {
  slug: string;
  name: string;
  referencePrefix: string;
  admin: Account;
  config: CompanyConfig;
}

export async function provisionCompany(em: EntityManager, input: CompanyInput) {
  const done: string[] = [];
  const config = configSchema.parse(input.config);
  const companies = em.getRepository(Company);
  let company = await companies.findOneBy({ slug: input.slug });
  if (!company) {
    company = await companies.save(
      companies.create({
        slug: input.slug,
        name: input.name,
        referencePrefix: input.referencePrefix,
      }),
    );
    done.push(`create company ${input.slug}`);
  }
  const admin = await ensureAccount(em, input.admin);
  if (admin.created) done.push(`create account for the administrator`);
  if (await ensureMember(em, company.id, admin.id, 'admin')) {
    done.push('make that account an administrator');
    if (!admin.created && (await dropUnprovenAccess(em, admin.id)))
      done.push(
        'remove the password and sessions of the existing account: its owner chooses a new one with "Forgot password", whose mail production cannot send until a mail provider is set up',
      );
  }
  const versions = em.getRepository(CompanyConfigVersion);
  if (!(await versions.existsBy({ companyId: company.id }))) {
    await versions.insert({
      ...config,
      companyId: company.id,
      version: 1,
      createdBy: null,
    });
    done.push('publish configuration version 1');
  }
  return { companyId: company.id, done };
}

export async function setStaffRole(
  em: EntityManager,
  slug: string,
  email: string,
  role: 'admin' | 'reviewer',
) {
  const company = await em.getRepository(Company).findOne({
    where: { slug },
    lock: { mode: 'pessimistic_write' },
  });
  const user = await em
    .getRepository(User)
    .findOneBy({ email: email.trim().toLowerCase() });
  const members = em.getRepository(CompanyMembership);
  const member =
    company &&
    user &&
    (await members.findOneBy({ companyId: company.id, userId: user.id }));
  if (!member) throw new Error('No staff member with this email there');
  if (role !== 'admin') await keepOneAdmin(em, member);
  await members.update({ id: member.id }, { role });
}
