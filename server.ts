import express from 'express';
import http from 'node:http';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { WebSocketServer, WebSocket } from 'ws';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);
const MAX_PLAYERS_PER_ROOM = 16;

interface PlayerState {
  id: string;
  name: string;
  color: string;
  x: number;
  y: number;
  z: number;
  rotY: number;
  toolId: string;
  vehicleId: string | null;
  cleaning: boolean;
  level: number;
  dustCollected: number;
  character?: Record<string, unknown>;
}

interface CleanedPatch {
  x: number;
  z: number;
  r: number;
}

interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  color: string;
  text: string;
  ts: number;
}

interface RoomState {
  id: string;
  players: Map<string, { ws: WebSocket; state: PlayerState }>;
  cleanedPatches: CleanedPatch[];
  chat: ChatMessage[];
  totalTeamKg: number;
}

const rooms = new Map<string, RoomState>();

function getOrCreateRoom(roomId: string): RoomState {
  let room = rooms.get(roomId);
  if (!room) {
    room = {
      id: roomId,
      players: new Map(),
      cleanedPatches: [],
      chat: [],
      totalTeamKg: 0,
    };
    rooms.set(roomId, room);
  }
  return room;
}

function broadcast(room: RoomState, payload: unknown, excludeId?: string) {
  const data = JSON.stringify(payload);
  for (const [pid, client] of room.players) {
    if (pid !== excludeId && client.ws.readyState === WebSocket.OPEN) {
      client.ws.send(data);
    }
  }
}

async function startServer() {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    const activeRooms = Array.from(rooms.values()).map((r) => ({
      id: r.id,
      players: r.players.size,
      maxPlayers: MAX_PLAYERS_PER_ROOM,
      totalTeamKg: Math.round(r.totalTeamKg),
    }));
    res.json({ ok: true, rooms: activeRooms });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws) => {
    let joinedRoom: RoomState | null = null;
    let playerId: string | null = null;

    ws.on('message', (raw) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(String(raw)) as Record<string, unknown>;
      } catch {
        return;
      }

      const type = String(msg.type || '');

      if (type === 'join') {
        const roomId = String(msg.roomId || 'lunar-alpha').slice(0, 32);
        const room = getOrCreateRoom(roomId);
        if (room.players.size >= MAX_PLAYERS_PER_ROOM) {
          ws.send(
            JSON.stringify({
              type: 'error',
              message: `Xona to'lgan (${MAX_PLAYERS_PER_ROOM}/${MAX_PLAYERS_PER_ROOM} o'yinchi).`,
            }),
          );
          return;
        }

        playerId = `p_${Math.random().toString(36).slice(2, 10)}`;
        const palette = [
          '#f59e0b',
          '#38bdf8',
          '#34d399',
          '#fb7185',
          '#a78bfa',
          '#facc15',
          '#2dd4bf',
          '#f97316',
        ];
        const color = palette[room.players.size % palette.length];
        const name = String(msg.name || 'Astronavt').trim().slice(0, 20) || 'Astronavt';

        const state: PlayerState = {
          id: playerId,
          name,
          color,
          x: Number(msg.x) || 0,
          y: Number(msg.y) || 0,
          z: Number(msg.z) || 14,
          rotY: Number(msg.rotY) || 0,
          toolId: String(msg.toolId || 'toothbrush'),
          vehicleId: msg.vehicleId ? String(msg.vehicleId) : null,
          cleaning: false,
          level: Math.max(1, Number(msg.level) || 1),
          dustCollected: Math.max(0, Number(msg.dustCollected) || 0),
          character: (msg.character as Record<string, unknown>) || undefined,
        };

        joinedRoom = room;
        room.players.set(playerId, { ws, state });

        ws.send(
          JSON.stringify({
            type: 'init',
            selfId: playerId,
            roomId: room.id,
            maxPlayers: MAX_PLAYERS_PER_ROOM,
            players: Array.from(room.players.values()).map((p) => p.state),
            cleanedPatches: room.cleanedPatches.slice(-600),
            chat: room.chat.slice(-30),
            totalTeamKg: room.totalTeamKg,
          }),
        );

        broadcast(room, { type: 'player:joined', player: state }, playerId);
        return;
      }

      if (!joinedRoom || !playerId) return;
      const client = joinedRoom.players.get(playerId);
      if (!client) return;

      if (type === 'move') {
        const s = client.state;
        s.x = Number(msg.x) || 0;
        s.y = Number(msg.y) || 0;
        s.z = Number(msg.z) || 0;
        s.rotY = Number(msg.rotY) || 0;
        s.toolId = String(msg.toolId || s.toolId);
        s.vehicleId = msg.vehicleId ? String(msg.vehicleId) : null;
        s.cleaning = Boolean(msg.cleaning);
        s.level = Math.max(1, Number(msg.level) || s.level);
        if (msg.character) {
          s.character = msg.character as Record<string, unknown>;
        }

        broadcast(
          joinedRoom,
          {
            type: 'player:moved',
            player: s,
          },
          playerId,
        );
      } else if (type === 'clean:patch') {
        const patch: CleanedPatch = {
          x: Number(msg.x) || 0,
          z: Number(msg.z) || 0,
          r: Math.min(18, Math.max(0.5, Number(msg.r) || 1.5)),
        };
        const kg = Math.max(0, Math.min(500, Number(msg.kg) || 0));
        client.state.dustCollected += kg;
        joinedRoom.totalTeamKg += kg;
        joinedRoom.cleanedPatches.push(patch);
        if (joinedRoom.cleanedPatches.length > 1500) {
          joinedRoom.cleanedPatches.shift();
        }
        broadcast(
          joinedRoom,
          {
            type: 'clean:patch',
            playerId,
            patch,
            totalTeamKg: joinedRoom.totalTeamKg,
          },
          playerId,
        );
      } else if (type === 'chat') {
        const text = String(msg.text || '').trim().slice(0, 180);
        if (!text) return;
        const chatMsg: ChatMessage = {
          id: `m_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          senderId: playerId,
          senderName: client.state.name,
          color: client.state.color,
          text,
          ts: Date.now(),
        };
        joinedRoom.chat.push(chatMsg);
        if (joinedRoom.chat.length > 50) joinedRoom.chat.shift();
        broadcast(joinedRoom, { type: 'chat', message: chatMsg });
      }
    });

    ws.on('close', () => {
      if (joinedRoom && playerId) {
        joinedRoom.players.delete(playerId);
        broadcast(joinedRoom, { type: 'player:left', playerId });
        if (joinedRoom.players.size === 0) {
          rooms.delete(joinedRoom.id);
        }
      }
    });
  });

  const distDir = path.resolve(__dirname, 'dist');
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(distDir);

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Moon Tycoon 3D server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Server startup failed:', err);
  process.exit(1);
});
