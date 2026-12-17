"""A fictional workshop batch with two names out of order."""


def _pdf(pages):
    # Each page and its text stream occupy consecutive objects after the fonts.
    kids = " ".join(f"{5 + 2 * i} 0 R" for i in range(len(pages)))
    objects = [
        "<< /Type /Catalog /Pages 2 0 R >>",
        f"<< /Type /Pages /Count {len(pages)} /Kids [{kids}] /MediaBox [0 0 792 612] "
        "/Resources << /Font << /Serif 3 0 R /Sans 4 0 R >> >> >>",
        "<< /Type /Font /Subtype /Type1 /BaseFont /Times-Roman >>",
        "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>",
    ]
    for page in pages:
        objects.append(f"<< /Type /Page /Parent 2 0 R /Contents {len(objects) + 2} 0 R >>")
        objects.append(f"<< /Length {len(page)} >>\nstream\n{page}endstream")

    pdf = bytearray(b"%PDF-1.4\n")
    offsets = ["0000000000 65535 f \n"]
    for i, obj in enumerate(objects, 1):
        offsets.append(f"{len(pdf):010d} 00000 n \n")
        pdf.extend(f"{i} 0 obj\n{obj}\nendobj\n".encode("ascii"))
    start = len(pdf)
    pdf.extend(f"xref\n0 {len(offsets)}\n{''.join(offsets)}trailer\n"
               f"<< /Size {len(offsets)} /Root 1 0 R >>\nstartxref\n{start}\n%%EOF\n".encode("ascii"))
    return bytes(pdf)


def _page(name, number):
    return f"""0.99 0.98 0.94 rg 0 0 792 612 re f
0.05 0.26 0.25 rg 0 0 34 612 re f
0.72 0.45 0.16 RG 1 w 56 26 710 560 re S
0.72 0.45 0.16 rg
640 536 m 656 488 l 704 472 l 656 456 l 640 408 l 624 456 l 576 472 l 624 488 l h f
0.05 0.26 0.25 rg
640 514 m 652 472 l 640 430 l 628 472 l h f
BT /Sans 13 Tf 104 510 Td (NORTHFOLD FIELD SCHOOL) Tj ET
BT /Serif 41 Tf 104 430 Td (Certificate of Completion) Tj ET
BT /Serif 19 Tf 104 350 Td (Presented to) Tj ET
BT /Serif 56 Tf 104 285 Td ({name}) Tj ET
104 259 m 715 259 l S
BT /Serif 19 Tf 104 215 Td (for completing the six-hour workshop) Tj ET
BT /Sans 23 Tf 104 178 Td (Field Sketching in Watercolor) Tj ET
BT /Sans 12 Tf 104 86 Td (18 MAY 2026) Tj ET
BT /Sans 12 Tf 577 86 Td (CERTIFICATE   NF-{number:03d}) Tj ET
"""


def certificates():
    names = [
        "Mira Quill", "Oren Vale", "Nia Finch", "Silas Reed", "Ira Fern",
        "Tessa Wren", "Nico Lark", "Una Moss", "Juno Brook", "Remy Birch",
    ]
    roster = [names[1], names[0], *names[2:]]
    return [
        ["certificates.pdf", _pdf([_page(name, i) for i, name in enumerate(names, 1)])],
        ["roster.csv", "name\n" + "\n".join(roster) + "\n"],
        ["expected-review.txt", """Flag exactly two mismatches before export. Count roster entries after the header.
Page 1 reads Mira Quill. Roster entry 1 says Oren Vale.
Page 2 reads Oren Vale. Roster entry 2 says Mira Quill.
Pages 3 through 10 match. Each exported filename must identify the name on its page.
"""],
    ]
