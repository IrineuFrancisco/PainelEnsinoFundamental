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
cd /var/www/PainelEnsinoFundamental && git fetch origin && git reset --hard origin/main && npm run build && chown -R www-data:www-data /var/www/PainelEnsinoFundamental/dist && systemctl reload nginx
```

### Atualização quando houver novas dependências no `package.json`
```bash
cd /var/www/PainelEnsinoFundamental && git fetch origin && git reset --hard origin/main && npm install && npm run build && chown -R www-data:www-data /var/www/PainelEnsinoFundamental/dist && systemctl reload nginx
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
