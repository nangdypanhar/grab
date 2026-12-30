import { Body, Controller, Get, Patch } from '@nestjs/common';
import { ApiOkResponse } from '@nestjs/swagger';
import { z } from 'zod';
import { Db } from '../database/db.js';
import { CurrentUser, SignedIn } from '../identity/access.js';
import type { SessionUser } from '../identity/sessions.service.js';
import { Company } from './company.entity.js';

const companySchema = z.strictObject({
  name: z.string().trim().min(1).max(80),
});
const EXAMPLE = { id: '4c2a…', name: 'Grab', slug: 'grab' };

@Controller({ path: 'company', version: '1' })
export class CompanyController {
  constructor(private readonly db: Db) {}

  @Get()
  @SignedIn()
  @ApiOkResponse({ schema: { example: EXAMPLE } })
  read(@CurrentUser() user: SessionUser) {
    return this.db.as(user, async (em) => {
      const { id, name, slug } = await em
        .getRepository(Company)
        .findOneByOrFail({ id: user.companyId });
      return { id, name, slug };
    });
  }

  @Patch()
  @SignedIn('admin')
  @ApiOkResponse({ schema: { example: EXAMPLE } })
  async update(
    @Body({ schema: companySchema }) body: z.infer<typeof companySchema>,
    @CurrentUser() user: SessionUser,
  ) {
    await this.db.as(user, (em) =>
      em.getRepository(Company).update({ id: user.companyId }, body),
    );
    return this.read(user);
  }
}
