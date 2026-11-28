# Unified Catalog Automation Blueprint: TCA

At a scale of **565 albums** with multiple colorways per album, manual processing using ChatGPT would require handling over **6,000+ images**. Assuming an average of 2 minutes per image for prompt-submitting, waiting, downloading, sorting, and naming, this would take **over 200 hours of continuous manual labor** and lead to severe styling inconsistencies and text hallucinations.

Automation is not just recommended; it is the **only viable, high-quality, and scalable solution**.

This document outlines a fully automated, professional-grade pipeline designed to scrape the Yupoo catalog, parse product metadata, segment product images, and composite them into the signature uniform TCA concrete studio layouts with 100% pixel-perfect text and graphics overlays.

---

## 🏗️ System Architecture Overview

The pipeline runs sequentially in four distinct stages:

```mermaid
graph TD
    A["1. Yupoo Crawling & Scraping"] -->|"Raw Images & Album Titles"| B["2. Metadata Extraction (LLM Vision)"]
    B -->|"Structured JSON Database"| C["3. Image Segmentation (Background Removal)"]
    C -->|"Isolated Model/Product PNGs"| D["4. Hybrid Compositing & Layout Engine"]
    D -->|"Uniform High-Res E-commerce Assets"| E[("Saved Folder / Catalog Ready")]
```

---

## 📂 Stage 1: Yupoo Scraping & Asset Acquisition

We write a lightweight Python crawler using **Playwright** or **Scrapy** to pull the albums from the catalog.

### Technical Challenges & Solutions
1. **Anti-Scraping & Headers**: Yupoo restricts direct hotlinking of images. The crawler must supply specific headers (`Referer: https://yupoo.com`) to download image binary files.
2. **Dynamic Lazy Loading**: Playwright scroll loops are utilized to trigger lazy-loaded images on page loads.

### Python Crawler Implementation Blueprint

```python
import os
import requests
import json
from bs4 import BeautifulSoup
from playwright.sync_api import sync_playwright

BASE_URL = "https://alirapheal.x.yupoo.com"
HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)",
    "Referer": BASE_URL
}

def scrape_yupoo_catalog():
    print("🚀 Initializing Yupoo Crawler...")
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page()
        page.goto(f"{BASE_URL}/categories/")
        
        # Scroll to load all albums dynamically
        for _ in range(15): 
            page.evaluate("window.scrollTo(0, document.body.scrollHeight)")
            page.wait_for_timeout(1000)
            
        soup = BeautifulSoup(page.content(), 'html.parser')
        albums = []
        
        album_cards = soup.select('.showindex__album')
        for card in album_cards:
            title = card.select_one('.showindex__title').text.strip()
            link = BASE_URL + card.get('href')
            thumbnail = card.select_one('img').get('src')
            
            albums.append({
                "raw_title": title,
                "album_url": link,
                "thumbnail_url": thumbnail
            })
            
        print(f"✅ Found {len(albums)} albums in the catalog.")
        browser.close()
        return albums
```

---

## 🤖 Stage 2: Product Metadata Parsing (Vision LLM)

Album titles on Yupoo follow a semi-structured format (e.g., `C-K1186#360GSM Colored Contrast`, `C-S26014#420GSM Heavyweight`). We parse this metadata into structured records using a fast vision LLM (e.g., **Gemini 1.5 Flash** or **GPT-4o-mini**) by passing the raw title and primary thumbnail.

### Output Target JSON
```json
{
  "sku": "C-K1186",
  "name": "Colored Contrast Waffle Crew",
  "fabric_weight": "360GSM",
  "fit": "oversized",
  "material": "100% Premium Cotton",
  "category": "tops",
  "base_price": 320,
  "colors": ["Onyx Black", "Chalk White", "Slate Grey"]
}
```

---

## ✂️ Stage 3: Image Segmentation & Background Isolation

To ensure a perfectly uniform concrete studio background across all products, we segment the model or product on a hanger and discard the original background.

### Method Options:
* **Option A (High-Performance Local)**: Use `rembg` (an open-source python wrapper around U2-Net / ISNet). It runs on CPU/GPU locally and is **100% free**.
* **Option B (Ultra-Clean Cloud API)**: Use the **Clipdrop Background Removal API** or **Photoroom API**. They handle fine details like loose clothing threads or hair flawlessly for about $0.02 per image.

```python
from rembg import remove
from PIL import Image

def isolate_product(input_path, output_path):
    """
    Strips background locally and outputs a transparent PNG.
    """
    input_img = Image.open(input_path)
    output_img = remove(input_img)
    output_img.save(output_path, "PNG")
    print(f"✂️ Background removed for {input_path}")
```

---

## 🎨 Stage 4: The Hybrid Compositing & Layout Engine

> [!WARNING]
> **Why Generative AI alone is dangerous for this stage:**
> If you ask DALL-E 3 or Midjourney to write "RATEDR ZIP HOODIE" and add little color dots and premium labels, it will hallucinate spelling errors, pixelate the details, make the logos look messy, and fail to keep the exact same font sizes or layout layout bounds across all 565 products.

### The Professional Solution: The Hybrid Layering Engine
We use Python's **Pillow (PIL)** and **Matplotlib/OpenCV** to build a rendering pipeline.

* **Base Layer**: A single, ultra-premium, high-resolution concrete background texture (generated once or shot as a reference photo).
* **Subject Layer**: The transparent model/product PNG from Stage 3, pasted in the center with a soft drop shadow.
* **Graphic Overlay Layer**: Standard vector-sharp text, custom-designed premium icons (distressed wash, oversized fit, GSM badges), and dynamic color swatch dots drawn programmatically at the bottom.

```mermaid
classDiagram
    class CompositeImage {
        +ConcreteBackground Base
        +IsolatedSubject CenterPNG
        +TextOverlay SKU_and_Specs
        +ColorwayDots HexValues
    }
```

### Layout Overlay Script Example
```python
from PIL import Image, ImageDraw, ImageFont

def render_ecommerce_card(subject_png_path, bg_path, metadata, output_card_path):
    # Load background & transparent subject
    bg = Image.open(bg_path).resize((1200, 1200))
    subject = Image.open(subject_png_path)
    
    # Calculate scale maintaining aspect ratio to fit the model in the frame
    subject.thumbnail((800, 900))
    
    # Composite subject with background
    bg.paste(subject, (200, 150), subject) # using alpha channel as mask
    
    # Draw vector overlays
    draw = ImageDraw.Draw(bg)
    font_bold = ImageFont.truetype("Outfit-Bold.ttf", 36)
    font_regular = ImageFont.truetype("Outfit-Regular.ttf", 20)
    
    # Draw Product Title & SKU
    draw.text((60, 60), metadata["name"].upper(), fill=(255, 255, 255), font=font_bold)
    draw.text((60, 105), f"SKU: {metadata['sku']} | {metadata['fabric_weight']}", fill=(200, 200, 200), font=font_regular)
    
    # Draw Specs on the left side
    specs = [metadata["material"], f"{metadata['fit'].upper()} FIT", "PREMIUM DISTRESSED WASH"]
    for i, spec in enumerate(specs):
        y_pos = 900 + (i * 35)
        # Draw small spec badge box
        draw.rounded_rectangle([60, y_pos, 320, y_pos + 28], radius=5, fill=(40, 40, 40))
        draw.text((70, y_pos + 3), spec, fill=(255, 255, 255), font=font_regular)
        
    # Draw Colorway Dots on bottom-right
    draw.text((950, 990), "COLORWAYS", fill=(180, 180, 180), font=font_regular)
    for index, hex_color in enumerate(metadata["colors"]):
        x_pos = 960 + (index * 40)
        draw.ellipse([x_pos, 1020, x_pos + 25, 1045], fill=hex_color, outline=(255, 255, 255), width=1)
        
    # Save the polished uniform e-commerce asset
    bg.save(output_card_path, "JPEG", quality=95)
    print(f"🔥 Card generated: {output_card_path}")
```

---

## 📈 Execution & Delivery Options

We can orchestrate this execution using the following tiers:

| Tier | Strategy | Cost Estimation | Timeline | Best For |
| :--- | :--- | :--- | :--- | :--- |
| **Tier 1: Cloud-GPU Pipeline** *(Recommended)* | Write a centralized Python master script that scrapes Yupoo and calls specialized AI APIs (e.g. Replicate/Clipdrop) in parallel. | ~$80 - $120 total API costs | **2 - 4 hours** (fully automated) | Production launch ready, ultra-premium quality. |
| **Tier 2: Semi-Automated Run** | Write a crawler to download all raw assets in perfect folders, parse specs into a CSV, and batch segment them using local CPU scripts (`rembg`). | **$0.00** | **2 - 3 days** (processing time) | High-fidelity testing. |
| **Tier 3: Phased Batching** | Start by automating the **Top 50 Best Sellers** first to populate the prototype website, then run background automation for the remaining catalog in batches. | Proportional | **1 hour** | Immediate client review. |

---

> [!TIP]
> **Immediate Action Plan**: 
> 1. We can write a script to scrape and download the **top 10 albums** from Yupoo to test this pipeline instantly right here in our environment.
> 2. We can configure the compositing layout to perfectly match the fonts, colors, and layout aesthetics of the React prototype we are building.
