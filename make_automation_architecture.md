# ☁️ Make.com Streetwear Catalog Ingestion Scenario Blueprint

If you want a **100% visual, cloud-based, and zero-code** solution that does not require dealing with terminal commands, Chrome debuggers, or Python setups, **Make.com** (formerly Integromat) is the absolute gold standard. 

By linking Make.com to a dynamic template engine like **Bannerbear**, you get the **exact, pixel-perfect e-commerce card layout** with concrete backgrounds, beautiful text, spec badges, and color dots automatically, running entirely in the cloud!

---

## 🏗️ The Make.com Scenario Architecture

Here is how the automated workflow maps visually inside Make.com:

```mermaid
graph LR
    A["1. Google Sheets<br/>(Yupoo URLs & SKU specs)"] -->|"Trigger: New Row"| B["2. Apify / HTTP<br/>(Scrapes Yupoo Photos)"]
    B -->|"Raw Image File"| C["3. Photoroom API<br/>(Removes Background)"]
    C -->|"Transparent PNG"| D["4. Bannerbear API<br/>(Composites concrete layout)"]
    D -->|"Uniform Styled JPG"| E["5. Google Drive<br/>(Uploads finished card)"]
```

---

## 🛠️ Step-by-Step Scenario Configuration Guide

### Step 1: Create your Input Database (Google Sheets)
Create a simple Google Sheet to hold your catalog queue with these columns:
* `Yupoo Album URL`
* `SKU` (e.g. `C-K1186`)
* `Product Name` (e.g. `Waffle Contrast Crew`)
* `GSM Weight` (e.g. `360GSM`)
* `Material Specs` (e.g. `100% Cotton`)
* `Fit Type` (e.g. `Boxy Crop`)
* `Color Hex Codes` (e.g. `#0f0f10, #e5e5e0`)

---

### Step 2: Design the Visual Card Template (Bannerbear)
Instead of drawing coordinates with code, you design your card visually in **Bannerbear.com**:
1. Create a free Bannerbear account and click **Create a Template**.
2. Set the canvas size to `1200 x 1200` pixels.
3. **Background**: Upload your premium concrete background texture.
4. **Product Placeholder**: Add an Image Container named `product_image` centered in the frame. Enable **Drop Shadow** on this container in the editor.
5. **Text Placeholders**: Add dynamic text boxes named `product_name`, `sku_code`, `gsm_weight`, `material`, and `fit_badge`. Style these with premium Google Fonts (like Inter or Outfit) to match your brand.
6. **Color Dot Placeholders**: Add three circular shapes named `color_1`, `color_2`, and `color_3`.

---

### Step 3: Build the Make.com Scenario

#### 🔌 Node 1: Google Sheets (Watch Rows)
* **Action**: `Watch Rows`
* **Configuration**: Select your spreadsheet. When a new product row is added, it triggers the scenario.

#### 🕷️ Node 2: HTTP (Get a File)
* **Action**: `Get a File`
* **Configuration**: Pass the Yupoo image URL from the Google Sheet (or a scraped list).
* *(Note: To scrape the Yupoo catalog pages in batch, you can use a pre-built **Apify Yupoo Scraper** actor, which outputs the exact direct image paths directly to Make!).*

#### ✂️ Node 3: Photoroom (Remove Background)
* **Action**: `Remove Background` (Native Make.com module)
* **Configuration**: 
  * Map **Input File** to the output of Node 2.
  * Photoroom instantly strips the cluttered store/warehouse background and returns a transparent product PNG inside Make's buffer.

#### 🎨 Node 4: Bannerbear (Create an Image)
* **Action**: `Create an Image`
* **Configuration**:
  * Select the template you designed in Step 2.
  * **Modifications**: Map your Google Sheet values to your template variables:
    * `product_name` ➡️ Google Sheet `Product Name`
    * `sku_code` ➡️ Google Sheet `SKU`
    * `gsm_weight` ➡️ Google Sheet `GSM Weight`
    * `fit_badge` ➡️ Google Sheet `Fit Type`
    * `product_image` (Image URL) ➡️ Photoroom's transparent PNG output URL.
    * `color_1` (Color property) ➡️ Google Sheet `Color Hex 1`

#### 💾 Node 5: Google Drive (Upload a File)
* **Action**: `Upload a File`
* **Configuration**:
  * Select your destination catalog folder.
  * Map **File** to the output URL returned by Bannerbear.
  * Set **Title** to `{{SKU}}_uniform_card.jpg`.

---

## 📈 Tiers of Automation Execution

| Parameter | 💻 Local Python Engine | ☁️ Make.com No-Code Pipeline |
| :--- | :--- | :--- |
| **Setup Barrier** | Requires terminal commands, script debugging, and runtime environments. | **Zero code**. Fully visual, drag-and-drop integration in your browser. |
| **Text & Layout** | Drawn programmatically using coordinate lines (Pillow). | Designed visually inside **Bannerbear** with custom fonts, shapes, and shadows. |
| **Reliability** | Susceptible to path errors, machine setups, and local library locks. | Runs on cloud servers with **99.9% uptime** and handles thousands of images in parallel. |
| **Output perfection** | Dependent on local segmentation fidelity. | Uses high-fidelity APIs (**Photoroom**) ensuring **hair-line precise stripping** matching your reference. |

---

## 🚀 Recommended Action
If you want to bypass the local Windows Chrome command issues entirely and show the client a production-ready cloud integration, **this Make.com + Bannerbear setup is the absolute best way to deliver this project.**
