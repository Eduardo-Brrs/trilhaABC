-- ---------------------------------------------------------------------
-- 0008: view de acompanhamento (RF-10)
-- Uma linha por atividade vinculada a uma criança. O tempo e os acertos
-- são calculados aqui, e não gravados.
-- ---------------------------------------------------------------------

CREATE VIEW vw_acompanhamento AS
SELECT
  v.escola_id,
  v.crianca_id,
  c.nome                                   AS crianca_nome,
  a.id                                     AS atividade_id,
  a.titulo                                 AS atividade_titulo,
  a.formato,
  ct.nome                                  AS conteudo_nome,
  CASE WHEN r.id IS NULL THEN 'NAO_CONCLUIDA' ELSE 'CONCLUIDA' END AS situacao,
  r.concluida_em,
  r.concluida_em - r.iniciada_em           AS tempo,
  -- Acertos: respostas com alternativa correta, apenas no formato Questões.
  CASE WHEN a.formato = 'QUESTOES' AND r.id IS NOT NULL THEN
    (SELECT count(*)
       FROM realizacao_resposta rr
       JOIN alternativa al ON al.id = rr.alternativa_id
      WHERE rr.realizacao_id = r.id
        AND al.correta)
  END                                      AS acertos,
  CASE WHEN a.formato = 'QUESTOES' THEN
    (SELECT count(*) FROM questao q WHERE q.atividade_id = a.id)
  END                                      AS total_questoes,
  u.nome                                   AS registrado_por_nome,
  r.atencao,
  r.engajamento,
  r.interesse,
  ea.nome                                  AS estado_antes,
  ed.nome                                  AS estado_depois,
  r.observacoes
FROM vinculo_atividade v
JOIN crianca c          ON c.id = v.crianca_id
JOIN atividade a        ON a.id = v.atividade_id
JOIN conteudo ct        ON ct.id = a.conteudo_id
LEFT JOIN realizacao r  ON r.crianca_id = v.crianca_id AND r.atividade_id = v.atividade_id
LEFT JOIN responsavel rp ON rp.id = r.registrado_por
LEFT JOIN usuario u     ON u.id = rp.usuario_id
LEFT JOIN estado_crianca ea ON ea.id = r.estado_antes_id
LEFT JOIN estado_crianca ed ON ed.id = r.estado_depois_id;
