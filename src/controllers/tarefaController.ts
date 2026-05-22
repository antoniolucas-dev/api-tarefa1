// src/controllers/tarefaController.ts
import { Request, Response } from "express";
import * as TarefaModel from "../models/tarefaModel";
import { ApiResponse, Tarefa, FiltroQuery } from "../interfaces";

const M = TarefaModel as any;

// 1. FUNÇÕES ORIGINAIS DO PROFESSOR (MANTIDAS)

export async function listar(req: Request<{},{},{},FiltroQuery>, res: Response): Promise<void> {
    try {
        let tarefas = await TarefaModel.listarTodas();
        if (req.query.concluida === "true") tarefas = tarefas.filter(t => t.concluida);
        if (req.query.concluida === "false") tarefas = tarefas.filter(t => !t.concluida);
        if (req.query.prioridade) tarefas = tarefas.filter(t => t.prioridade === req.query.prioridade);
        res.json({ sucesso: true, dados: tarefas } as ApiResponse<Tarefa[]>);
    } catch { 
        res.status(500).json({ sucesso: false, erro: 'Erro interno' }); 
    }
}

export async function criar(req: Request, res: Response): Promise<void> {
    try {
        const { titulo, descricao, prioridade } = req.body;
        const erros: string[] = [];
        if (!titulo || typeof titulo !== "string" || titulo.trim() === "") erros.push("titulo é obrigatório");
        if (!["alta","media","baixa"].includes(prioridade)) erros.push("prioridade inválida");
        if (erros.length > 0) { res.status(400).json({ sucesso: false, erros }); return; }
        const nova = await TarefaModel.criar({ titulo, descricao, prioridade });
        res.status(201).json({ sucesso: true, dados: nova });
    } catch { 
        res.status(500).json({ sucesso: false, erro: 'Erro interno' }); 
    }
}

// 2. NOVAS FUNÇÕES DA API RESTFUL (CORRIGIDO REQ.PARAMS)

export async function buscarPorId(req: Request, res: Response): Promise<void> {
    try {
        const params = req.params as any;
        const id = parseInt(params.id);
        if (isNaN(id)) {
            res.status(400).json({ sucesso: false, erro: 'ID inválido.' });
            return;
        }

        const buscarFn = M.buscarPorId || M.obterPorId || M.obter || M.listarPorId;
        const tarefa = await buscarFn(id);
        
        if (!tarefa) {
            res.status(404).json({ sucesso: false, erro: 'Tarefa não encontrada.' });
            return;
        }
        res.json({ sucesso: true, dados: tarefa });
    } catch { 
        res.status(500).json({ sucesso: false, erro: 'Erro interno' }); 
    }
}

export async function atualizar(req: Request, res: Response): Promise<void> {
    try {
        const params = req.params as any;
        const id = parseInt(params.id);
        if (isNaN(id)) {
            res.status(400).json({ sucesso: false, erro: 'ID inválido.' });
            return;
        }

        const { titulo, descricao, prioridade, concluida } = req.body;
        const erros: string[] = [];

        if (titulo !== undefined && (typeof titulo !== "string" || titulo.trim() === "")) erros.push("titulo inválido");
        if (prioridade !== undefined && !["alta", "media", "baixa"].includes(prioridade)) erros.push("prioridade inválida");
        if (erros.length > 0) {
            res.status(400).json({ sucesso: false, erros });
            return;
        }

        const buscarFn = M.buscarPorId || M.obterPorId || M.obter;
        const atualizarFn = M.atualizar || M.editar || M.salvar;

        const tarefaExistente = await buscarFn(id);
        if (!tarefaExistente) {
            res.status(404).json({ sucesso: false, erro: 'Tarefa não encontrada.' });
            return;
        }

        const dadosAtualizados = {
            titulo: titulo ?? tarefaExistente.titulo,
            descricao: descricao ?? tarefaExistente.descricao,
            prioridade: prioridade ?? tarefaExistente.prioridade,
            concluida: concluida !== undefined ? Boolean(concluida) : tarefaExistente.concluida
        };

        const tarefaAtualizada = await atualizarFn(id, dadosAtualizados);
        res.json({ sucesso: true, dados: tarefaAtualizada });
    } catch { 
        res.status(500).json({ sucesso: false, erro: 'Erro interno' }); 
    }
}

export async function remover(req: Request, res: Response): Promise<void> {
    try {
        const params = req.params as any;
        const id = parseInt(params.id);
        if (isNaN(id)) {
            res.status(400).json({ sucesso: false, erro: 'ID inválido.' });
            return;
        }

        const removerFn = M.remover || M.excluir || M.deletar || M.deletarTarefa;
        await removerFn(id);
        res.status(204).send();
    } catch { 
        res.status(500).json({ sucesso: false, erro: 'Erro interno' }); 
    }
}

// 3. FUNÇÕES DE RENDERIZAÇÃO DAS PÁGINAS (EJS)

export async function listarPagina(req: Request, res: Response): Promise<void> {
    try {
        const tarefas = await TarefaModel.listarTodas();
        res.render('tarefas', { tarefas });
    } catch { 
        res.render('erro', { mensagem: 'Erro ao carregar a listagem de tarefas.' }); 
    }
}

export async function detalhePagina(req: Request, res: Response): Promise<void> {
    try {
        const params = req.params as any;
        const id = parseInt(params.id);
        if (isNaN(id)) {
            res.render('erro', { mensagem: 'ID da tarefa inválido.' });
            return;
        }

        const buscarFn = M.buscarPorId || M.obterPorId || M.obter;
        const tarefa = await buscarFn(id);
        
        if (!tarefa) {
            res.render('erro', { mensagem: 'Tarefa não encontrada.' });
            return;
        }
        res.render('detalhe', { tarefa });
    } catch { 
        res.render('erro', { mensagem: 'Erro ao carregar detalhes da tarefa.' }); 
    }
}

export function cadastrarPagina(req: Request, res: Response): void {
    res.render('cadastrar');
}

// 4. FUNÇÕES DOS FORMULÁRIOS DAS PÁGINAS (CORRIGIDO CONCLUIDA E MODEL)

export async function cadastrarForm(req: Request, res: Response): Promise<void> {
    try {
        const { titulo, descricao, prioridade } = req.body;
        if (!titulo || typeof titulo !== "string" || titulo.trim() === "") {
            res.render('erro', { mensagem: 'O título é obrigatório.' });
            return;
        }

        // Usa o objeto flexível M e remove o campo 'concluida' que o model original rejeita
        await M.criar({
            titulo,
            descricao,
            prioridade: prioridade || "media"
        });
        res.redirect('/pagina/tarefas');
    } catch { 
        res.render('erro', { mensagem: 'Erro ao criar tarefa pelo formulário.' }); 
    }
}

export async function concluirForm(req: Request, res: Response): Promise<void> {
    try {
        const params = req.params as any;
        const id = parseInt(params.id);
        if (isNaN(id)) {
            res.render('erro', { mensagem: 'ID inválido.' });
            return;
        }

        const buscarFn = M.buscarPorId || M.obterPorId || M.obter;
        const atualizarFn = M.atualizar || M.editar || M.salvar;

        const tarefa = await buscarFn(id);
        if (!tarefa) {
            res.render('erro', { mensagem: 'Tarefa não encontrada.' });
            return;
        }

        await atualizarFn(id, { concluida: !tarefa.concluida });
        res.redirect('/pagina/tarefas');
    } catch { 
        res.render('erro', { mensagem: 'Erro ao alternar status da tarefa.' }); 
    }
}

export async function excluirForm(req: Request, res: Response): Promise<void> {
    try {
        const params = req.params as any;
        const id = parseInt(params.id);
        if (isNaN(id)) {
            res.render('erro', { mensagem: 'ID inválido.' });
            return;
        }

        const removerFn = M.remover || M.excluir || M.deletar || M.deletarTarefa;
        await removerFn(id);
        res.redirect('/pagina/tarefas');
    } catch { 
        res.render('erro', { mensagem: 'Erro ao excluir tarefa.' }); 
    }
}