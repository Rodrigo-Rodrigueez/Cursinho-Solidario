DOCS = lista_questoes_simulado_enem lista_questoes_simulado_enem_2

.PHONY: all clean

all:
	for doc in $(DOCS); do \
	  pdflatex -interaction=nonstopmode $$doc.tex; \
	  pdflatex -interaction=nonstopmode $$doc.tex; \
	done

clean:
	rm -f *.aux *.log *.out *.toc
