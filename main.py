from fastapi import FastAPI, Request
from fastapi.templating import Jinja2Templates
from fastapi.staticfiles import StaticFiles

app = FastAPI()

templates = Jinja2Templates(directory="templates")

app.mount("/static", StaticFiles(directory="static"), name="static")

leitos = [
    {"leito": "403.11", "quarto": "403", "unidade": "POSTO II", "status": "LIVRE"},
    {"leito": "403.12", "quarto": "403", "unidade": "POSTO II", "status": "LIVRE"},
    {"leito": "403.13", "quarto": "403", "unidade": "POSTO II", "status": "OCUPADO"},
    {"leito": "403.14", "quarto": "403", "unidade": "POSTO II", "status": "LIVRE"},
    {"leito": "404.15", "quarto": "404", "unidade": "POSTO II", "status": "OCUPADO"},
    {"leito": "404.16", "quarto": "404", "unidade": "POSTO II", "status": "LIVRE"},
    {"leito": "404.17", "quarto": "404", "unidade": "POSTO II", "status": "OCUPADO"},
    {"leito": "404.18", "quarto": "404", "unidade": "POSTO II", "status": "LIVRE"},
    {"leito": "405.19", "quarto": "405", "unidade": "POSTO II", "status": "LIVRE"},
    {"leito": "405.20", "quarto": "405", "unidade": "POSTO II", "status": "OCUPADO"},
    {"leito": "406.23", "quarto": "406", "unidade": "POSTO II", "status": "OCUPADO"},
    {"leito": "406.24", "quarto": "406", "unidade": "POSTO II", "status": "OCUPADO"},
    {"leito": "101.01", "quarto": "101", "unidade": "POSTO I", "status": "LIVRE"},
    {"leito": "101.02", "quarto": "101", "unidade": "POSTO I", "status": "OCUPADO"},
    {"leito": "102.03", "quarto": "102", "unidade": "POSTO I", "status": "LIVRE"},
    {"leito": "102.04", "quarto": "102", "unidade": "POSTO I", "status": "OCUPADO"},
]


@app.get("/")
def painel(request: Request):
    return templates.TemplateResponse(
        request,
        "painel.html",
        {}
    )


@app.get("/api/leitos")
def lista_leitos():
    return leitos