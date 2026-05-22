// src/routes/tarefaRoutes.ts
import { Router } from "express";
import * as TC from "../controllers/tarefaController";

export const tarefaRoutes = Router();

// API (JSON) – Thunder Client
tarefaRoutes.get("/tarefas",      TC.listar);
tarefaRoutes.get("/tarefas/:id",  TC.buscarPorId);
tarefaRoutes.post("/tarefas",     TC.criar);
tarefaRoutes.put("/tarefas/:id",    TC.atualizar);
tarefaRoutes.delete("/tarefas/:id", TC.remover);

// Páginas (EJS) – Navegador
tarefaRoutes.get("/pagina/tarefas",           TC.listarPagina);
tarefaRoutes.get("/pagina/cadastrar",         TC.cadastrarPagina);
tarefaRoutes.get("/pagina/tarefas/:id",       TC.detalhePagina);
tarefaRoutes.post("/pagina/tarefas/cadastrar", TC.cadastrarForm);
tarefaRoutes.post("/pagina/tarefas/:id/concluir", TC.concluirForm);
tarefaRoutes.post("/pagina/tarefas/:id/excluir", TC.excluirForm);