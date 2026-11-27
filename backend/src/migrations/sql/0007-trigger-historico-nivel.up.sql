-- ---------------------------------------------------------------------
-- 0007: trigger do histórico do nível de alfabetização (RF-05.7)
--
-- A aplicação altera o nível dentro de uma transação e, antes do UPDATE,
-- executa SELECT set_config('app.usuario_id', $1, true), com o id do
-- usuário como parâmetro. O "true" faz a variável valer só até o fim da
-- transação, como um SET LOCAL.
--
-- current_setting('app.usuario_id', true) devolve nulo quando a variável
-- não existe e texto vazio numa conexão do pool que já a usou antes. Nos
-- dois casos a trigger lança um erro, e a alteração é desfeita.
--
-- A função é SECURITY DEFINER, com dono trilha_admin: ela insere no
-- histórico mesmo com a conta trilha_app tendo só SELECT nessa tabela.
-- O search_path fixo impede que um objeto de mesmo nome em outro schema
-- seja usado no lugar do original.
-- ---------------------------------------------------------------------

CREATE FUNCTION fn_historico_nivel_crianca()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_usuario text := current_setting('app.usuario_id', true);
BEGIN
  IF v_usuario IS NULL OR v_usuario = '' THEN
    RAISE EXCEPTION 'app.usuario_id não definido na transação'
      USING HINT = 'Execute SELECT set_config(''app.usuario_id'', <id>, true) antes de alterar o nível.';
  END IF;

  INSERT INTO historico_nivel_crianca (escola_id, crianca_id, nivel_anterior, nivel_novo, alterado_por)
  VALUES (NEW.escola_id, NEW.id, OLD.nivel_alfabetizacao, NEW.nivel_alfabetizacao, v_usuario::integer);

  RETURN NULL;
END;
$$;

CREATE TRIGGER trg_historico_nivel_crianca
AFTER UPDATE OF nivel_alfabetizacao ON crianca
FOR EACH ROW
WHEN (OLD.nivel_alfabetizacao IS DISTINCT FROM NEW.nivel_alfabetizacao)
EXECUTE FUNCTION fn_historico_nivel_crianca();
