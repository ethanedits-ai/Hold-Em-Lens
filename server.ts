import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const VALID_RANKS = new Set(['2', '3', '4', '5', '6', '7', '8', '9', 'T', 'J', 'Q', 'K', 'A']);
const VALID_SUITS = new Set(['s', 'h', 'd', 'c']);

function normalizeCard(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  let cleaned = raw.trim().replace(/\s+/g, '');
  if (!cleaned) return null;

  // Handle unicode suit symbols if model emits them
  cleaned = cleaned
    .replace(/♠/g, 's')
    .replace(/♥/g, 'h')
    .replace(/♦/g, 'd')
    .replace(/♣/g, 'c');

  // Handle "10" rank
  if (cleaned.startsWith('10')) {
    cleaned = 'T' + cleaned.slice(2);
  }

  if (cleaned.length !== 2) return null;
  const rank = cleaned[0].toUpperCase();
  const suit = cleaned[1].toLowerCase();

  if (!VALID_RANKS.has(rank) || !VALID_SUITS.has(suit)) return null;
  return `${rank}${suit}`;
}

async function startServer() {
  const app = express();
  const port = process.env.NODE_ENV === 'production' ? Number(process.env.PORT) || 3000 : 3000;

  app.use(express.json({ limit: '15mb' }));

  app.post('/api/scan-hand', async (req, res) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        res.status(500).json({
          error: 'GEMINI_API_KEY is not configured. Please check Settings > Secrets.',
        });
        return;
      }

      const { imageBase64, mimeType } = req.body ?? {};
      if (typeof imageBase64 !== 'string' || !imageBase64.trim()) {
        res.status(400).json({ error: 'Missing image data for analysis.' });
        return;
      }

      const safeMime =
        typeof mimeType === 'string' && mimeType.startsWith('image/')
          ? mimeType
          : 'image/png';

      // Strip data URL prefix if accidentally included
      const base64Data = imageBase64.includes(',')
        ? imageBase64.split(',')[1]
        : imageBase64;

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const prompt = `Analyze this Texas Hold'em poker screenshot or table photo and extract the exact game state.

Rules for extraction:
1. Card notation: Use strict 2-character codes. Ranks: A, K, Q, J, T (for 10), 9, 8, 7, 6, 5, 4, 3, 2. Suits: s (spades), h (hearts), d (diamonds), c (clubs). Examples: "As", "Kh", "Td", "2c".
2. Pay close attention to 4-color decks (often Clubs = green, Diamonds = blue, Hearts = red, Spades = black/charcoal) as well as traditional 2-color decks. Verify both the suit icon shape and color.
3. heroCards: Extract Hero's 2 face-up hole cards (usually positioned at the bottom center seat). Return [] if not visible.
4. boardCards: Extract visible community cards in the center of the table in order (0 preflop, 3 flop, 4 turn, 5 river). Return [] if preflop.
5. opponentsCount: Count the number of ACTIVE opponents still in the hand (players who still hold face-down card backs or have not folded — ignore empty seats and players marked Fold / dimmed out). Must be an integer from 1 to 8. Default to 1 if unclear.
6. raisingOpponentsCount: Count how many of those active opponents have an active bet, raise, 3-bet, or all-in chip stack/action label in front of them on the current street (indicating they just bet or raised). Must be an integer from 0 to opponentsCount.
7. currentPot: Extract the total numeric pot currently in the middle (strip currency symbols like $, €, £, commas, or "BB"). Return 0 if unreadable.
8. amountToCall: Extract the numeric amount Hero needs to pay to call (check the "Call X" action button or facing bet amount). Return 0 if Hero faces a check or if unreadable.
9. notes: A concise 1-sentence summary of what was detected (e.g. "Detected Hero As Kh on Qs 7d 2c flop facing $15 into $45 pot vs 2 villains (1 raising).").`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: safeMime,
                data: base64Data,
              },
            },
            { text: prompt },
          ],
        },
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              heroCards: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "Hero's 2 hole cards in 2-char notation like ['As', 'Kd']",
              },
              boardCards: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "Visible community board cards (0 to 5 cards) in 2-char notation",
              },
              opponentsCount: {
                type: Type.INTEGER,
                description: 'Number of active opponents still in the hand (1 to 8)',
              },
              raisingOpponentsCount: {
                type: Type.INTEGER,
                description: 'Number of active opponents who have just bet or raised (0 to opponentsCount)',
              },
              currentPot: {
                type: Type.NUMBER,
                description: 'Total current pot size as a numeric value',
              },
              amountToCall: {
                type: Type.NUMBER,
                description: 'Numeric amount required for Hero to call',
              },
              notes: {
                type: Type.STRING,
                description: 'Short 1-sentence summary of extracted state',
              },
            },
            required: [
              'heroCards',
              'boardCards',
              'opponentsCount',
              'raisingOpponentsCount',
              'currentPot',
              'amountToCall',
              'notes',
            ],
          },
        },
      });

      const rawText = (response.text ?? '{}').trim();
      const parsed = JSON.parse(rawText);

      const used = new Set<string>();
      const heroCards: string[] = [];
      if (Array.isArray(parsed.heroCards)) {
        for (const item of parsed.heroCards) {
          const norm = normalizeCard(item);
          if (norm && !used.has(norm) && heroCards.length < 2) {
            used.add(norm);
            heroCards.push(norm);
          }
        }
      }

      const boardCards: string[] = [];
      if (Array.isArray(parsed.boardCards)) {
        for (const item of parsed.boardCards) {
          const norm = normalizeCard(item);
          if (norm && !used.has(norm) && boardCards.length < 5) {
            used.add(norm);
            boardCards.push(norm);
          }
        }
      }

      const rawOpp = Number(parsed.opponentsCount);
      const opponentsCount = Number.isFinite(rawOpp)
        ? Math.min(8, Math.max(1, Math.round(rawOpp)))
        : 1;

      const rawPot = Number(parsed.currentPot);
      const currentPot = Number.isFinite(rawPot) && rawPot >= 0 ? rawPot : 0;

      const rawCall = Number(parsed.amountToCall);
      const amountToCall = Number.isFinite(rawCall) && rawCall >= 0 ? rawCall : 0;

      const rawRaising = Number(parsed.raisingOpponentsCount);
      let raisingOpponentsCount = Number.isFinite(rawRaising)
        ? Math.min(opponentsCount, Math.max(0, Math.round(rawRaising)))
        : 0;
      if (raisingOpponentsCount === 0 && amountToCall > 0) {
        raisingOpponentsCount = 1;
      }

      const notes =
        typeof parsed.notes === 'string' && parsed.notes.trim()
          ? parsed.notes.trim()
          : 'Hand details extracted from screenshot.';

      res.json({
        heroCards,
        boardCards,
        opponentsCount,
        raisingOpponentsCount,
        currentPot,
        amountToCall,
        notes,
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to analyze screenshot.';
      console.error('Scan hand error:', err);
      res.status(500).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Hold 'Em Lens server running on http://0.0.0.0:${port}`);
  });
}

startServer();
