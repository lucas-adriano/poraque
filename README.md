# Poraquê ⚡

Um poraquê (peixe-elétrico) em pixel art que nada acima do prompt do Claude Code e solta faíscas quando um comando de terminal (Bash ou PowerShell) executado pelo Claude falha.

## Instalação

No prompt de uma sessão do Claude Code no terminal:

```
/plugin install poraque --marketplace lucas-adriano/poraque
```

Responda `y` para adicionar o marketplace e escolha o escopo.

Ou direto no shell:

```
claude plugin install poraque --marketplace lucas-adriano/poraque
```

No aplicativo para desktop: clique no + ao lado da caixa de texto, depois em Plugins, Add marketplace com `lucas-adriano/poraque` e, por fim, Add plugin.

## Uso

- Clique nele para uma arrancada: acelera rápido e freia aos poucos. Pelo teclado, `Ctrl+X` e `Tab` focam a faixa, e `Enter` aciona.
- `/poraque` esconde ou mostra o bicho. Escondido, a animação para.
- O desenho ocupa 5 linhas e só aparece se houver pelo menos 46 colunas livres.
- As cores ficam melhores em terminais com suporte a cores de 24 bits.

O mod não acessa a rede nem lê seus arquivos: ele só verifica se o comando de terminal falhou.

## Desenvolvimento

```
claude plugin validate .
claude plugin test .
```
