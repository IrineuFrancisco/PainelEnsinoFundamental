# Rotina de Atualização do Servidor — Painel Ensino Fundamental SESI

Guia rápido para publicar novas versões do painel no servidor Proxmox (Container `104`).

---

## Informações do Ambiente

| Item | Valor |
| :--- | :--- |
| **Host Proxmox (SSH)** | `root@10.187.226.79` — Porta `9922` |
| **Container LXC** | `104` (`painel-sesi-infantil`) |
| **Diretório no Container** | `/var/www/PainelEnsinoFundamental` |
| **Pasta publicada (build)** | `/var/www/PainelEnsinoFundamental/dist` |
| **Servidor Web** | `nginx` (portas `80` e `8105`) |
| **Branch principal** | `main` (`origin/main`) |

---

## Passo 1 — Enviar as alterações do seu PC (Windows) para o Git

No PowerShell, dentro da pasta do projeto:

```powershell
cd C:\Apps\PainelMeninas\PainelEnsinoFundamental

# (Opcional, recomendado) Testar a build localmente antes de subir
npm run build

# Enviar para o repositório Git
git add .
git commit -m "Descreva brevemente o que foi alterado"
git push
```

---

## Passo 2 — Conectar no Container `104` via SSH

Em uma janela do PowerShell no Windows:

```powershell
ssh -t -p 9922 root@10.187.226.79 "pct enter 104"
```

*(Caso prefira em duas etapas: `ssh -p 9922 root@10.187.226.79` e, após entrar no host, `pct enter 104`.)*

---

## Passo 3 — Atualizar o código, gerar a build e recarregar o Nginx

Já dentro do container (`root@painel-sesi-infantil:~#`), execute o bloco abaixo:

### Atualização padrão (sem novas bibliotecas no `package.json`)
```bash
cd /var/www/PainelEnsinoFundamental && git fetch origin && git reset --hard origin/main && npm run build && chown -R www-data:www-data /var/www/PainelEnsinoFundamental/dist && systemctl restart painel-aulas-api && systemctl reload nginx
```

### Atualização quando houver novas dependências no `package.json`
```bash
cd /var/www/PainelEnsinoFundamental && git fetch origin && git reset --hard origin/main && npm install && npm run build && chown -R www-data:www-data /var/www/PainelEnsinoFundamental/dist /var/www/PainelEnsinoFundamental/server && systemctl restart painel-aulas-api && systemctl reload nginx
```

---

## Configuração Única da API Local SQLite (Aulas dos Períodos)

As aulas dos períodos ficam salvas no banco local SQLite em `/var/www/PainelEnsinoFundamental/server/data/aulas.db` (ignorado pelo Git para não ser apagado nas atualizações).

Execute os passos abaixo **uma única vez** dentro do container `104`:

1. **Instalar e ativar o serviço `systemd` da API SQLite:**
   ```bash
   mkdir -p /var/www/PainelEnsinoFundamental/server/data
   chown -R www-data:www-data /var/www/PainelEnsinoFundamental/server
   cp /var/www/PainelEnsinoFundamental/deploy/painel-aulas-api.service /etc/systemd/system/
   systemctl daemon-reload
   systemctl enable --now painel-aulas-api
   ```

2. **Testar se a API SQLite está respondendo:**
   ```bash
   curl http://127.0.0.1:3005/api/health
   ```

3. **Adicionar o proxy `/api/` no Nginx:**
   - Localize o arquivo do site no Nginx (ex.: `grep -rn "8105" /etc/nginx/`).
   - Dentro do bloco `server { ... }`, adicione o trecho de `deploy/nginx-api-aulas.conf`:
     ```nginx
     location /api/ {
         proxy_pass http://127.0.0.1:3005;
         proxy_http_version 1.1;
         proxy_set_header Host $host;
         proxy_set_header X-Real-IP $remote_addr;
         proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
     }
     ```
   - Valide e recarregue o Nginx:
     ```bash
     nginx -t && systemctl reload nginx
     ```

---

## Passo 4 — Conferir e encerrar a sessão

1. Abra o painel no navegador ou na TV e faça um recarregamento forçado (**`Ctrl + Shift + R`**) para limpar o cache local.
2. Para sair do container e fechar o SSH:
   ```bash
   exit
   ```

---

## Notas e Solução Rápida de Problemas

- **Erro `dubious ownership` no Git:**
  Caso apareça em algum novo container ou após reset do usuário `root`, rode uma única vez:
  ```bash
  git config --global --add safe.directory /var/www/PainelEnsinoFundamental
  ```
- **Alterações de banco de dados (Supabase):**
  Se a atualização envolver novas tabelas ou colunas (ex.: `supabase_lembretes_schema.sql`), lembre-se de executar o script SQL correspondente no **SQL Editor** do painel do Supabase antes ou logo após publicar a build.
- **Verificar status do Nginx (se o site não responder):**
  ```bash
  systemctl status nginx
  nginx -t
  ```
