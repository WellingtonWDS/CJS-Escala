-- Validação da migração 023 em banco descartável (após seed.sql).
\set ON_ERROR_STOP on
BEGIN;
INSERT INTO public.users(user_id,username,email,password_hash) VALUES('70000000-0000-4000-8000-000000000031','Pessoa','termos@exemplo.test','x');
INSERT INTO cjs_private.users(id,identity_subject,name) VALUES('10000000-0000-0000-0000-000000000093','70000000-0000-4000-8000-000000000031','Pessoa');
INSERT INTO cjs_private.sessions(id,user_id,expires_at) VALUES('40000000-0000-0000-0000-000000000093','10000000-0000-0000-0000-000000000093',now()+interval '1 hour');
CREATE FUNCTION pg_temp.ok(cond boolean,msg text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN IF cond IS NOT TRUE THEN RAISE EXCEPTION 'FALHOU: %',msg; END IF; RAISE NOTICE 'ok: %',msg; END $$;
CREATE FUNCTION pg_temp.erro(cmd text) RETURNS text LANGUAGE plpgsql AS $$
BEGIN EXECUTE cmd; RETURN 'sem erro'; EXCEPTION WHEN OTHERS THEN RETURN SQLSTATE||' '||SQLERRM; END $$;
GRANT EXECUTE ON FUNCTION pg_temp.ok(boolean,text),pg_temp.erro(text) TO cjs_authenticated;
SELECT set_config('request.jwt.claims','{"role":"cjs_authenticated","iss":"cjs-escala-api","aud":"cjs-postgrest","sub":"10000000-0000-0000-0000-000000000093","sid":"40000000-0000-0000-0000-000000000093"}',true);
SET LOCAL ROLE cjs_authenticated;
SELECT pg_temp.ok((cjs_api.terms_status('2026-12-01')->>'accepted')::boolean=false,'versão ainda não aceita');
SELECT pg_temp.ok(pg_temp.erro($$SELECT cjs_api.terms_status('qualquer')$$) LIKE 'PT400%','versão inválida recusada');
SELECT pg_temp.ok((cjs_api.accept_terms('2026-12-01','Navegador')->>'accepted')::boolean,'aceite registrado');
SELECT pg_temp.ok((cjs_api.terms_status('2026-12-01')->>'accepted')::boolean,'aceite consultado');
SELECT pg_temp.ok((cjs_api.accept_terms('2026-12-01','Outro')->>'acceptedAt')=(cjs_api.terms_status('2026-12-01')->>'acceptedAt'),'primeiro aceite preservado');
SELECT pg_temp.ok((cjs_api.terms_status('2027-01-01')->>'accepted')::boolean=false,'nova versão exige novo aceite');
RESET ROLE;
SELECT pg_temp.ok((SELECT user_agent FROM cjs_private.terms_acceptances WHERE user_id='10000000-0000-0000-0000-000000000093')='Navegador','navegador do primeiro aceite');
ROLLBACK;
