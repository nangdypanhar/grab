
from docling.datamodel.base_models import InputFormat
from docling.datamodel.pipeline_options import (
    PdfPipelineOptions,
    RapidOcrOptions
)
from docling.document_converter import (
    DocumentConverter,
    PdfFormatOption
)


def create_converter():

    pipeline_options = PdfPipelineOptions()

    pipeline_options.do_ocr = True
    pipeline_options.do_table_structure = True

    # Explicitly configure RapidOCR
    pipeline_options.ocr_options = RapidOcrOptions()

    pipeline_options.document_timeout = 300

    converter = DocumentConverter(
        format_options={
            InputFormat.PDF: PdfFormatOption(
                pipeline_options=pipeline_options
            )
        }
    )

    return converter
