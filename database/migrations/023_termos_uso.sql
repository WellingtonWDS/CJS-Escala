-- Executar após 022 no banco cjs_escala.
-- Termos de Uso e Privacidade (LGPD): o aceite de cada usuário fica registrado com a
-- versão dos termos, a data e hora e o navegador usado. Uma nova versão exige novo aceite.
BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL ROLE cjs_owner;

CREATE TABLE cjs_private.terms_acceptances (
 user_id uuid NOT NULL REFERENCES cjs_private.users,
 version text NOT NULL CHECK (version ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'),
 accepted_at timestamptz NOT NULL DEFAULT now(),
 user_agent text CHECK (user_agent IS NULL OR length(user_agent) <= 300),
 PRIMARY KEY (user_id, version)
);
ALTER TABLE cjs_private.terms_acceptances ENABLE ROW LEVEL SECURITY;

-- Situação do aceite da versão informada para o próprio usuário.
CREATE FUNCTION cjs_api.terms_status(p_version text) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog,cjs_private AS $$
DECLARE who uuid:=cjs_private.actor(); quando timestamptz;
BEGIN
 IF who IS NULL THEN RAISE SQLSTATE 'PT401' USING MESSAGE='Sessão inválida.'; END IF;
 IF p_version IS NULL OR p_version !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' THEN RAISE SQLSTATE 'PT400' USING MESSAGE='Versão dos termos inválida.'; END IF;
 SELECT accepted_at INTO quando FROM cjs_private.terms_acceptances WHERE user_id=who AND version=p_version;
 RETURN jsonb_build_object('version',p_version,'accepted',quando IS NOT NULL,'acceptedAt',quando);
END $$;

-- Registro do aceite (idempotente: o primeiro aceite da versão é preservado).
CREATE FUNCTION cjs_api.accept_terms(p_version text,p_user_agent text) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,cjs_private AS $$
DECLARE who uuid:=cjs_private.actor(); quando timestamptz;
BEGIN
 IF who IS NULL THEN RAISE SQLSTATE 'PT401' USING MESSAGE='Sessão inválida.'; END IF;
 IF p_version IS NULL OR p_version !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' THEN RAISE SQLSTATE 'PT400' USING MESSAGE='Versão dos termos inválida.'; END IF;
 INSERT INTO cjs_private.terms_acceptances(user_id,version,user_agent)
 VALUES(who,p_version,left(nullif(btrim(coalesce(p_user_agent,'')),''),300))
 ON CONFLICT (user_id,version) DO NOTHING;
 SELECT accepted_at INTO quando FROM cjs_private.terms_acceptances WHERE user_id=who AND version=p_version;
 RETURN jsonb_build_object('version',p_version,'accepted',true,'acceptedAt',quando);
END $$;

REVOKE ALL ON FUNCTION cjs_api.terms_status(text),cjs_api.accept_terms(text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION cjs_api.terms_status(text),cjs_api.accept_terms(text,text) TO cjs_authenticated;
NOTIFY pgrst,'reload schema';
COMMIT;
