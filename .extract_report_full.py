from docx import Document
p=r'C:\Users\USER\Downloads\ITec144_Final_Project_Requirements_ByteSaver.docx'
d=Document(p)
for i,para in enumerate(d.paragraphs):
 t=para.text.strip()
 if t: print(f'P{i}: {t}')
for ti,table in enumerate(d.tables):
 print(f'\nTABLE {ti+1}')
 for row in table.rows:
  print(' | '.join(c.text.replace('\n',' / ') for c in row.cells))
