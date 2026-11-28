import zipfile
import xml.etree.ElementTree as ET
import sys
import os

def get_docx_text(path):
    try:
        doc = zipfile.ZipFile(path)
        xml_content = doc.read('word/document.xml')
        root = ET.fromstring(xml_content)
        
        namespaces = {'w': 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'}
        
        text = []
        for paragraph in root.iter('{http://schemas.openxmlformats.org/wordprocessingml/2006/main}p'):
            p_text = []
            for run in paragraph.iter('{http://schemas.openxmlformats.org/wordprocessingml/2006/main}t'):
                if run.text:
                    p_text.append(run.text)
            if p_text:
                text.append("".join(p_text))
        return "\n".join(text)
    except Exception as e:
        return f"Error: {e}"

if __name__ == "__main__":
    wp = "e:\\Projects\\TCA\\TCA_Client_Meeting_Guide.docx"
    if os.path.exists(wp):
        print(f"Reading {wp}...")
        text = get_docx_text(wp)
        with open("e:\\Projects\\TCA\\scratch_meeting_guide_text.txt", "w", encoding="utf-8") as f:
            f.write(text)
        print("Done! Extracted to scratch_meeting_guide_text.txt")
        print("Preview (first 1000 chars):")
        print(text[:1000])
    else:
        print(f"File not found: {wp}")
