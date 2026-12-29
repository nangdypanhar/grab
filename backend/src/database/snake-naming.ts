import { DefaultNamingStrategy } from 'typeorm';

const snake = (name: string) =>
  name.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);

/** companyId is stored as company_id, unless the column is named by hand. */
export class SnakeNaming extends DefaultNamingStrategy {
  override columnName(
    propertyName: string,
    customName: string,
    prefixes: string[],
  ) {
    return customName
      ? super.columnName(propertyName, customName, prefixes)
      : snake(super.columnName(propertyName, customName, prefixes));
  }
}
