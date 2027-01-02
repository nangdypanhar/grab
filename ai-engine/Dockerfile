FROM python:3.12-slim
# OpenCV and the PDF reader need these
RUN apt-get update && apt-get install -y --no-install-recommends libgl1 libglib2.0-0 libxcb1 && rm -rf /var/lib/apt/lists/*
WORKDIR /app
ENV PYTHONUNBUFFERED=1 HF_HOME=/models
COPY requirements.txt ./
# The processor-only build of torch: the normal one brings gigabytes of graphics card files
RUN pip install --no-cache-dir $(grep -E '^torch(vision)?==' requirements.txt) --index-url https://download.pytorch.org/whl/cpu \
 && pip install --no-cache-dir -r requirements.txt
COPY . .
# Download the reading models now, so the first proposal does not wait for them
RUN python -c "from docling.datamodel.base_models import InputFormat; from document_reader.ocr import create_converter; create_converter().initialize_pipeline(InputFormat.PDF)" \
 && useradd --create-home engine && mkdir -p uploads outputs data && chown engine uploads outputs data
ENV HF_HUB_OFFLINE=1
USER engine
EXPOSE 8000
CMD ["python", "-m", "uvicorn", "api:app", "--host", "0.0.0.0", "--port", "8000"]
