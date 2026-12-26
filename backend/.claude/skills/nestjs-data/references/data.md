# Data recipes

Every snippet here was run on Nest 12.5.1, with `@nestjs/typeorm` 12.0.3, `typeorm` 1.1.3 and `better-sqlite3` 12 (TypeORM 1.1 wants `better-sqlite3@^12`). Docs: https://docs.nestjs.com/data/typeorm.md

Contents: TypeORM (entities, a repository with paging and 409s, transactions, migrations), and rules.

## TypeORM

```bash
npm i @nestjs/typeorm typeorm better-sqlite3@12
```

```typescript
// app.module.ts
TypeOrmModule.forRoot({
  type: 'better-sqlite3',
  database: process.env.DATABASE_FILE ?? 'data/app.db',
  autoLoadEntities: true, // entities from every forFeature()
  synchronize: false, // true only for a throwaway dev database: it can drop columns and data
  migrations: ['dist/migrations/*.js'],
  migrationsRun: true, // apply pending migrations at startup (one instance at a time)
}),
```

```typescript
@Entity()
export class User {
  @PrimaryGeneratedColumn() id: number;
  @Column({ unique: true }) email: string;
  @OneToMany(() => Note, (note) => note.user) notes: Note[];
}

@Entity()
@Index(['userId', 'id'])
export class Note {
  @PrimaryGeneratedColumn() id: number;
  @Column() title: string;
  @Column() userId: number; // the foreign key as a plain column: filter and write it without loading the user
  @ManyToOne(() => User, (user) => user.notes, { onDelete: 'CASCADE' }) user: User;
  @CreateDateColumn() createdAt: Date;
}

// notes.module.ts: TypeOrmModule.forFeature([Note, User]); then in the service:
constructor(
  @InjectRepository(Note) private readonly notes: Repository<Note>,
  @InjectDataSource() private readonly dataSource: DataSource,
) {}

page(userId: number, limit: number, after = 0) {
  return this.notes.find({ where: { userId, id: MoreThan(after) }, order: { id: 'ASC' }, take: limit + 1 });
}

async update(userId: number, id: number, changes: Partial<Pick<Note, 'title'>>) {
  const result = await this.notes.update({ id, userId }, changes); // one UPDATE ... WHERE
  if (!result.affected) throw new NotFoundException('Note not found');
  return this.notes.findOneByOrFail({ id });
}

async createUser(email: string) {
  try {
    return await this.users.save(this.users.create({ email }));
  } catch (error) {
    // driverError.code: 'SQLITE_CONSTRAINT_UNIQUE' (better-sqlite3), '23505' (PostgreSQL)
    if (error instanceof QueryFailedError && ['SQLITE_CONSTRAINT_UNIQUE', '23505'].includes((error as any).driverError?.code))
      throw new ConflictException('Email already registered');
    throw error;
  }
}

userWithNotes(id: number) {
  return this.users.findOne({ where: { id }, relations: { notes: true } });
}

moveNotes(from: number, to: number) {
  return this.dataSource.transaction(async (manager) => {
    const result = await manager.getRepository(Note).update({ userId: from }, { userId: to }); // manager, not this.notes
    return result.affected;
  });
}
```

- Checked: loading a row, deleting it, then `save()`-ing the loaded entity inserts it again; `update({ id, userId }, ...)` on the deleted row reports `affected: 0`.
- Migrations are TypeORM's own classes, generated and run by its CLI from a `DataSource` file with the same options; they can't use Nest's dependency injection. Commands: https://typeorm.io/docs/advanced-topics/migrations/
- A `Repository` call is async even on `better-sqlite3`, so another request can run between a read and a write.

## Rules

- Keep queries in a repository or service, never in controllers, and scope every query by owner or tenant in the `WHERE`, not after loading.
- Read the relation in the same query (`relations`) or with one `IN (...)` query, not one query per row in a loop (N+1).
- Index what you filter and sort by together (`(userId, id)` for "a user's items in id order").
- Use database constraints (unique, foreign keys, `NOT NULL`) as the final check, and map their violations to 409/404 rather than letting them become 500s.
- Return what the API promises, not the row: drop password hashes and internal columns in the repository, or map to a response type.
- Don't use `:memory:` for data that must survive a restart, and don't use `synchronize: true` against a database with data you care about.
