/**
 * Unit tests for `gitnexus serve --port` validation (`src/cli/serve.ts`).
 *
 * A bad `--port` must be rejected before `createServer` runs, naming the
 * flag, instead of binding a random port (`0`) or failing late inside
 * `listen()` with Node's ERR_SOCKET_BAD_PORT.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const createServerMock = vi.hoisted(() => vi.fn(async () => undefined));
vi.mock('../../src/server/api.js', () => ({ createServer: createServerMock }));

import { parseServePort, serveCommand } from '../../src/cli/serve.js';
import { IntegerOptionError } from '../../src/cli/int-option.js';

describe('parseServePort', () => {
  it.each([
    ['1', 1],
    ['4747', 4747],
    [' 8080 ', 8080],
    ['65535', 65535],
  ])('accepts %j as %i', (value, expected) => {
    expect(parseServePort(value)).toBe(expected);
  });

  it.each(['0', 'abc', '48a', '1.5', '-1', '', '1e3', '0x10', '65536', '70000'])(
    'rejects %j with an error naming --port',
    (value) => {
      expect(() => parseServePort(value)).toThrow(IntegerOptionError);
      expect(() => parseServePort(value)).toThrow(/--port/);
    },
  );
});

describe('serveCommand --port validation', () => {
  beforeEach(() => {
    createServerMock.mockClear();
    process.exitCode = undefined;
  });

  afterEach(() => {
    process.exitCode = undefined;
  });

  it.each(['0', 'abc', '48a', '1.5', '70000'])(
    'rejects --port %j before starting the server',
    async (port) => {
      await serveCommand({ port });
      expect(createServerMock).not.toHaveBeenCalled();
      expect(process.exitCode).toBe(1);
    },
  );

  it('starts the server on a valid --port', async () => {
    await serveCommand({ port: '4748', host: '127.0.0.1' });
    expect(createServerMock).toHaveBeenCalledWith(4748, '127.0.0.1');
    expect(process.exitCode).toBeUndefined();
  });

  it('defaults to port 4747 on localhost', async () => {
    await serveCommand();
    expect(createServerMock).toHaveBeenCalledWith(4747, 'localhost');
  });
});
