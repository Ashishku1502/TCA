import re
import os
import sys

# Ensure UTF-8 output
sys.stdout.reconfigure(encoding='utf-8')

def analyze_catalog():
    path = "e:/Projects/TCA/src/app/data/products.ts"
    if not os.path.exists(path):
        print("Catalog not found")
        return
        
    with open(path, "r", encoding="utf-8") as f:
        content = f.read()
        
    categories = set(re.findall(r'"category":\s*"([^"]+)"', content))
    categories.update(re.findall(r"'category':\s*'([^']+)'", content))
    
    colors = set(re.findall(r'"name":\s*"([^"]+)"', content))
    colors.update(re.findall(r"'name':\s*'([^']+)'", content))
    
    sizes = set()
    # Find all sizes arrays
    for sizes_str in re.findall(r'"sizes":\s*\[([^\]]+)\]', content):
        for size in re.findall(r'"([^"]+)"', sizes_str):
            sizes.add(size)
        for size in re.findall(r"'([^']+)'", sizes_str):
            sizes.add(size)
            
    print("Unique categories:", categories)
    print("All unique sizes:", sorted(list(sizes)))
    # Print first 30 colors safely
    print("Sample unique colors (first 30):")
    for c in sorted(list(colors))[:30]:
        print(f"  - {c}")

if __name__ == "__main__":
    analyze_catalog()
