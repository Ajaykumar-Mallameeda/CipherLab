import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';

const config = parseEnv(readFileSync('.env', 'utf8'));
if (process.argv[2] !== '--confirm-delete-development-data' ||
    config.ENVIRONMENT !== 'development' ||
    (process.env.ENVIRONMENT && process.env.ENVIRONMENT !== 'development') ||
    process.env.COMPOSE_PROJECT_NAME || process.env.DOCKER_HOST || process.env.DOCKER_CONTEXT) {
  throw new Error('Reset requires the explicit confirmation flag, local Docker context and development .env.');
}
const context = spawnSync('docker', ['context', 'show'], { encoding: 'utf8' });
if (context.status !== 0 || !['default', 'desktop-linux'].includes(context.stdout.trim())) {
  throw new Error('Reset requires a recognised local Docker context.');
}
const inspect = spawnSync('docker', ['compose', 'config', '--format', 'json'], { encoding: 'utf8' });
if (inspect.status !== 0 || JSON.parse(inspect.stdout).services.api.environment.ENVIRONMENT !== 'development') {
  throw new Error('Compose must be configured for development.');
}
const result = spawnSync('docker', ['compose', 'down', '--volumes'], { stdio: 'inherit' });
process.exitCode = result.status ?? 1;
