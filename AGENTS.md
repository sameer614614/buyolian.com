# Deployment Steps

1. Create a Google Cloud Compute Engine VM (Ubuntu 22.04 LTS recommended), open HTTP/HTTPS firewall rules, and reserve a static IP.
2. Point DNS `A` records: `buyolian.com` (and optional `www`) plus `admin.buyolian.com` to the VM’s static IP.
3. SSH into the VM, run `sudo apt update && sudo apt upgrade -y`, then install Git, Node.js 18+, npm, PM2, and Nginx.
4. Clone or upload the project into `/var/www/buyolian`, then `cd` into it and run `npm install --production`.
5. Ensure the `data/` directory is writable by the deployment user; adjust permissions with `sudo chown -R deploy:deploy data` as needed.
6. Start the app with PM2: `pm2 start src/server.js --name buyolian` and `pm2 save`; enable it on boot with `pm2 startup`.
7. Configure Nginx:
   - `buyolian.com` server block proxies `location /` to `http://127.0.0.1:3000` with standard `proxy_set_header` values.
   - `admin.buyolian.com` server block proxies `location /` to `http://127.0.0.1:3000/admin/` and includes the same proxy headers.
   - Reload Nginx after testing with `sudo nginx -t && sudo systemctl reload nginx`.
8. Issue TLS certificates for both domains using Certbot: `sudo certbot --nginx -d buyolian.com -d www.buyolian.com -d admin.buyolian.com` (omit `www` if unused).
9. Restart PM2-managed processes (`pm2 restart buyolian`) and verify both domains respond over HTTPS.
10. Set up basic monitoring (e.g., `pm2 list`, `journalctl -u nginx`) and document the static IP, SSH credentials, and PM2 commands for future maintenance.
