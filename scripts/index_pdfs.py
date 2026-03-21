import os
import requests
import glob
import time

# Configuration
VISION_SERVICE_URL = "http://localhost:8000"
EMBED_ENDPOINT = f"{VISION_SERVICE_URL}/embed"
PDF_DIR = "./data/pdfs"  # Put your PDFs in this folder

def index_pdfs():
    print(f"--- Starting Bulk PDF Indexing for Multimodal PDF Research ---")
    
    # Ensure the directory exists
    if not os.path.exists(PDF_DIR):
        os.makedirs(PDF_DIR)
        print(f"Created directory '{PDF_DIR}'. Please place your PDF files there and run this script again.")
        return

    # Find all PDFs in the directory
    pdf_files = glob.glob(os.path.join(PDF_DIR, "*.pdf"))
    
    if not pdf_files:
        print(f"No PDF files found in '{PDF_DIR}'.")
        return

    print(f"Found {len(pdf_files)} PDF(s) to index.")

    # Check if the vision service is up
    try:
        health = requests.get(f"{VISION_SERVICE_URL}/health")
        if health.status_code != 200:
            print(f"Error: Vision service is not responding correctly ({health.status_code}). Is it running?")
            return
    except requests.exceptions.ConnectionError:
        print("Error: Could not connect to the Vision service. Please ensure it is running (e.g., via docker-compose up).")
        return

    success_count = 0
    
    for pdf_path in pdf_files:
        filename = os.path.basename(pdf_path)
        # Create a document ID based on the filename (without extension)
        document_id = os.path.splitext(filename)[0]
        
        print(f"\nIndexing: {filename} (ID: {document_id})...")
        start_time = time.time()
        
        try:
            with open(pdf_path, "rb") as f:
                # We use the 'files' parameter to upload the file as multipart/form-data
                # and 'data' for the form fields
                files = {"file": (filename, f, "application/pdf")}
                data = {"document_id": document_id}
                
                print(f"  Starting PDF-to-image conversion and embedding...")
                response = requests.post(EMBED_ENDPOINT, files=files, data=data)
                
                if response.status_code == 200:
                    result = response.json()
                    pages_indexed = result.get('pages_indexed', 0)
                    duration = time.time() - start_time
                    print(f"✅ Success: Indexed {pages_indexed} pages from '{filename}' in {duration:.2f} seconds.")
                    success_count += 1
                else:
                    print(f"❌ Failed to index '{filename}': Status {response.status_code}")
                    try:
                        print(f"   Response: {response.json()}")
                    except:
                        print(f"   Response: {response.text}")
                        
        except Exception as e:
            print(f"❌ Error processing '{filename}': {str(e)}")

    print(f"\n--- Indexing Complete ---")
    print(f"Successfully indexed {success_count} out of {len(pdf_files)} PDFs.")
