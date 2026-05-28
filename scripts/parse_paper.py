import sys
import json
import os
import fitz  # pymupdf

def main():
    if len(sys.argv) < 2:
        print(json.dumps({"error": "No file path provided"}))
        sys.exit(1)

    file_path = sys.argv[1]
    figures_dir = sys.argv[2] if len(sys.argv) > 2 else ""
    paper_id = os.path.splitext(os.path.basename(file_path))[0]

    try:
        doc = fitz.open(file_path)
    except Exception as e:
        print(json.dumps({"error": f"Failed to open PDF: {e}"}))
        sys.exit(1)

    title = ""
    authors = ""
    year = 0
    sections = []
    tables = []
    figures = []
    code_blocks = []
    references_text = ""

    meta = doc.metadata
    if meta:
        title = meta.get("title", "") or ""
        authors = meta.get("author", "") or ""
        if meta.get("creationDate"):
            import re
            m = re.search(r"D:(\d{4})", meta["creationDate"])
            if m:
                year = int(m.group(1))

    # Try to extract authors from first page text if metadata is empty
    if not authors and doc.page_count > 0:
        first_page = doc[0]
        text = first_page.get_text()
        lines = [l.strip() for l in text.split("\n") if l.strip()]

        author_candidates = []
        for i, line in enumerate(lines):
            # Skip very short lines and lines with @ (emails)
            if len(line) < 5 or "@" in line:
                continue
            # Pattern 1: Line with multiple commas, mostly capitalized words (author names)
            # e.g. "John Smith, Jane Doe, and Bob Johnson"
            # e.g. "John Smith1, Jane Doe2, Bob Johnson1*"
            words = line.split()
            if len(words) >= 2:
                capital_count = sum(1 for w in words if w and w[0].isupper())
                capital_ratio = capital_count / len(words)
                # Author lines typically have high capital ratio and contain commas or "•" or "and"
                if capital_ratio > 0.5:
                    has_author_markers = "," in line or "•" in line or " and " in line or "†" in line or "‡" in line or "*" in line
                    has_superscripts = any(c.isdigit() for c in line) and "," in line
                    if has_author_markers or has_superscripts or (capital_ratio > 0.8 and len(words) > 3):
                        # Make sure this isn't a section heading or abstract
                        is_abstract_like = line.lower().startswith(("abstract", "introduction", "index terms", "keywords"))
                        if not is_abstract_like:
                            author_candidates.append((i, line))

        if author_candidates:
            # Pick the first author line that appears after the title area
            authors = author_candidates[0][1]

        # Also try to get title from first page if metadata is empty
        if not title and lines:
            for line in lines[:15]:
                stripped = line.strip()
                if len(stripped) < 10 or "@" in stripped:
                    continue
                if stripped.lower().startswith(("abstract", "introduction", "keywords", "index terms", "a b s t r a c t")):
                    continue
                words = stripped.split()
                if len(words) < 3 or len(words) > 40:
                    continue
                # Require at least 2 capitalized words (length > 1) to filter out affiliations
                capped = sum(1 for w in words if w and len(w) > 1 and w[0].isupper())
                if capped >= 2:
                    title = stripped
                    break

    KNOWN_HEADINGS = [
        "abstract", "introduction", "related work", "background",
        "methodology", "method", "approach", "proposed method", "our approach",
        "problem formulation", "problem statement", "preliminaries",
        "experiment", "experimental setup", "experimental results",
        "evaluation", "results", "discussion", "conclusion",
        "future work", "limitations", "references", "appendix",
        "acknowledgments", "contributions", "overview",
    ]

    full_text = []
    current_heading = ""
    current_text = ""
    in_references = False

    for page_num, page in enumerate(doc, 1):
        blocks = page.get_text("dict")["blocks"]
        for block in blocks:
            if block["type"] == 0:  # text
                for line in block["lines"]:
                    span_text = ""
                    for span in line["spans"]:
                        span_text += span["text"]
                    raw = span_text.strip()
                    if raw:
                        raw_lower = raw.lower().rstrip(".:")
                        # Heuristic: large font or bold = heading
                        is_heading = False
                        if line["spans"]:
                            font_size = line["spans"][0].get("size", 0)
                            is_bold = "Bold" in line["spans"][0].get("font", "")
                            if font_size > 13 or (font_size > 11 and is_bold):
                                is_heading = True

                        # Fallback: match known academic section names
                        if not is_heading and len(raw) < 80:
                            if raw_lower in KNOWN_HEADINGS:
                                is_heading = True
                            else:
                                for h in KNOWN_HEADINGS:
                                    if raw_lower.startswith(h) and len(raw) < len(h) + 10:
                                        is_heading = True
                                        break

                        if is_heading:
                            if current_text.strip():
                                sections.append({
                                    "heading": current_heading,
                                    "text": current_text.strip(),
                                    "page_num": page_num
                                })
                            current_heading = raw
                            current_text = ""
                        else:
                            current_text += raw + " "

                    if "reference" in span_text.lower() and len(span_text.split()) < 5:
                        in_references = True

            elif block["type"] == 1:  # image
                if figures_dir:
                    try:
                        xref = block.get("number")
                        if xref:
                            base_img = doc.extract_image(xref)
                            img_bytes = base_img["image"]
                            ext = base_img["ext"]
                            fname = f"figure_{len(figures)}.{ext}"
                            fpath = os.path.join(figures_dir, fname)
                            with open(fpath, "wb") as f:
                                f.write(img_bytes)
                            figures.append({
                                "page": page_num,
                                "filename": fname,
                                "ext": ext
                            })
                        else:
                            figures.append(f"[Figure on page {page_num}]")
                    except Exception:
                        figures.append(f"[Figure on page {page_num}]")
                else:
                    figures.append(f"[Figure on page {page_num}]")

    if current_text.strip():
        sections.append({
            "heading": current_heading,
            "text": current_text.strip(),
            "page_num": len(doc)
        })

    # Basic code detection: look for common code patterns
    for section in sections:
        text = section["text"]
        if any(kw in text for kw in ["```", "def ", "class ", "import ", "function ", "const ", "let ", "var "]):
            code_blocks.append(text)

    doc.close()

    output = {
        "title": title,
        "authors": authors,
        "year": year,
        "sections": sections,
        "tables": tables,
        "figures": figures,
        "code_blocks": code_blocks,
        "references": references_text,
    }

    print(json.dumps(output))

if __name__ == "__main__":
    main()
