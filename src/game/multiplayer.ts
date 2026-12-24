import { CharacterCustomization, ChatEntry, RemotePlayerSnapshot } from './types';

export interface CleanedPatchEvent {
  x: number;
  z: number;
  r: number;
}

export interface MultiplayerCallbacks {
  onStatusChange: (connected: boolean, roomId: string, maxPlayers: number) => void;
  onPlayersChange: (players: RemotePlayerSnapshot[], selfId: string | null) => void;
  onRemoteCleanPatch: (patch: CleanedPatchEvent, totalTeamKg: number) => void;
  onChatHistory: (messages: ChatEntry[]) => void;
  onChatMessage: (message: ChatEntry) => void;
  onError: (msg: string) => void;
}

export class LunarMultiplayerClient {
  private ws: WebSocket | null = null;
  private roomId = 'lunar-alpha';
  private playerName = 'Astronavt';
  private selfId: string | null = null;
  private players = new Map<string, RemotePlayerSnapshot>();
  private reconnectTimer: number | null = null;
  private intentionalClose = false;
  private lastMoveSend = 0;

  constructor(private readonly cb: MultiplayerCallbacks) {}

  public connect(roomId: string, playerName: string) {
    this.intentionalClose = false;
    this.roomId = roomId || 'lunar-alpha';
    this.playerName = playerName || 'Astronavt';
    this.openSocket();
  }

  private openSocket() {
    this.clearSocket();
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const url = `${proto}//${window.location.host}/ws`;

    try {
      this.ws = new WebSocket(url);
    } catch {
      this.cb.onStatusChange(false, this.roomId, 16);
      return;
    }

    this.ws.onopen = () => {
      this.ws?.send(
        JSON.stringify({
          type: 'join',
          roomId: this.roomId,
          name: this.playerName,
        }),
      );
    };

    this.ws.onmessage = (ev) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(String(ev.data)) as Record<string, unknown>;
      } catch {
        return;
      }

      const type = String(msg.type || '');
      if (type === 'init') {
        this.selfId = String(msg.selfId || '');
        const maxPlayers = Number(msg.maxPlayers) || 16;
        this.players.clear();
        const list = (msg.players as RemotePlayerSnapshot[]) || [];
        for (const p of list) {
          this.players.set(p.id, p);
        }
        this.cb.onStatusChange(true, String(msg.roomId || this.roomId), maxPlayers);
        this.cb.onPlayersChange(Array.from(this.players.values()), this.selfId);

        const patches = (msg.cleanedPatches as CleanedPatchEvent[]) || [];
        const totalKg = Number(msg.totalTeamKg) || 0;
        for (const patch of patches) {
          this.cb.onRemoteCleanPatch(patch, totalKg);
        }
        this.cb.onChatHistory((msg.chat as ChatEntry[]) || []);
      } else if (type === 'player:joined') {
        const p = msg.player as RemotePlayerSnapshot;
        if (p && !this.players.has(p.id)) {
          this.players.set(p.id, p);
          this.cb.onPlayersChange(Array.from(this.players.values()), this.selfId);
        }
      } else if (type === 'player:moved') {
        const p = msg.player as RemotePlayerSnapshot;
        if (p) {
          this.players.set(p.id, p);
          this.cb.onPlayersChange(Array.from(this.players.values()), this.selfId);
        }
      } else if (type === 'player:left') {
        const pid = String(msg.playerId || '');
        if (this.players.delete(pid)) {
          this.cb.onPlayersChange(Array.from(this.players.values()), this.selfId);
        }
      } else if (type === 'clean:patch') {
        const patch = msg.patch as CleanedPatchEvent;
        if (patch) {
          this.cb.onRemoteCleanPatch(patch, Number(msg.totalTeamKg) || 0);
        }
      } else if (type === 'chat') {
        const m = msg.message as ChatEntry;
        if (m) this.cb.onChatMessage(m);
      } else if (type === 'error') {
        this.cb.onError(String(msg.message || 'Server xatoligi'));
      }
    };

    this.ws.onclose = () => {
      this.cb.onStatusChange(false, this.roomId, 16);
      if (!this.intentionalClose) {
        this.reconnectTimer = window.setTimeout(() => this.openSocket(), 2500);
      }
    };
  }

  public sendMove(payload: {
    x: number;
    y: number;
    z: number;
    rotY: number;
    toolId: string;
    vehicleId: string | null;
    cleaning: boolean;
    level: number;
    character?: CharacterCustomization;
  }) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    const now = performance.now();
    if (now - this.lastMoveSend < 65) return; // ~15 Hz
    this.lastMoveSend = now;
    this.ws.send(JSON.stringify({ type: 'move', ...payload }));
  }

  public sendCleanPatch(x: number, z: number, r: number, kg: number) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSON.stringify({ type: 'clean:patch', x, z, r, kg }));
  }

  public sendChat(text: string) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSON.stringify({ type: 'chat', text }));
  }

  private clearSocket() {
    if (this.reconnectTimer !== null) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.ws) {
      this.ws.onclose = null;
      this.ws.close();
      this.ws = null;
    }
  }

  public disconnect() {
    this.intentionalClose = true;
    this.clearSocket();
    this.players.clear();
    this.cb.onStatusChange(false, this.roomId, 16);
    this.cb.onPlayersChange([], null);
  }
}
