
from typing import Optional


def extract_tables(document):

    extracted_tables = []

    for index, table in enumerate(document.tables):

        # Convert table to DataFrame
        df = table.export_to_dataframe(doc=document)

        # Extract column names
        columns = [
            str(column)
            for column in df.columns
        ]

        # Extract table rows
        rows = []

        for row in df.itertuples(index=False, name=None):

            clean_row = [
                "" if value is None else str(value)
                for value in row
            ]

            rows.append(clean_row)

        # Get page number
        page_number: Optional[int] = None

        if table.prov:
            page_number = table.prov[0].page_no

        # Get caption
        caption = table.caption_text(doc=document)

        # Get Markdown representation
        markdown = table.export_to_markdown(doc=document)

        extracted_tables.append({
            "table_id": f"TABLE-{index + 1:03d}",
            "page_number": page_number,
            "caption": caption or None,
            "columns": columns,
            "rows": rows,
            "markdown": markdown
        })

    return extracted_tables
