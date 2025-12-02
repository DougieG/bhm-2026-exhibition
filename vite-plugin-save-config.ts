/**
 * Vite plugin to save exhibition config to file
 * This allows the editor to persist changes directly to the config file
 */

import type { Plugin } from 'vite';
import fs from 'fs';
import path from 'path';

export function saveConfigPlugin(): Plugin {
  return {
    name: 'save-config',
    configureServer(server) {
      // Add a middleware to handle config saves
      server.middlewares.use('/api/save-config', (req, res) => {
        if (req.method === 'POST') {
          let body = '';
          
          req.on('data', (chunk) => {
            body += chunk.toString();
          });
          
          req.on('end', () => {
            try {
              const config = JSON.parse(body);
              const configPath = path.join(process.cwd(), 'public/config/exhibition-config.json');
              
              fs.writeFileSync(configPath, JSON.stringify(config, null, 2));
              
              res.writeHead(200, { 'Content-Type': 'application/json' });
              res.end(JSON.stringify({ success: true, message: 'Config saved!' }));
              
              console.log('[SaveConfig] Configuration saved to:', configPath);
            } catch (error) {
              res.writeHead(500, { 'Content-Type': 'application/json' });
              res.end(JSON.stringify({ success: false, error: String(error) }));
            }
          });
        } else {
          res.writeHead(405);
          res.end('Method not allowed');
        }
      });
    }
  };
}
