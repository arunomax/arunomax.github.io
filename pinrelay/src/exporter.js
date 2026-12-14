// Export utilities for PinRelay:
// 1. Structured AI Fix Prompt (Cursor / Claude Code / Lovable / Bolt)
// 2. Annotated PNG via offscreen HTML5 Canvas
// 3. Self-contained Standalone Client Review HTML file (zero login, zero CDN)
// 4. Portable .pinrelay.json board package

const PRIORITY_COLORS = {
  Bug: "#ef4444",
  Copy: "#38bdf8",
  Visual: "#f59e0b",
};

const APPROVED_COLOR = "#22c55e";

// 1-click AI tool targets: same pins, coordinates, priorities and free cap; tailored header + instructions.
export const AI_TARGETS = {
  cursor: {
    label: "Cursor",
    heading: "Cursor Fix Request",
    intro: [
      "> Paste into Cursor chat (Agent mode) and @-mention the page or component files that render this screen.",
      "",
      "Apply the smallest clean diff for every **Open** pin below. Keep existing components, design tokens, and class names. Do not refactor unrelated code.",
    ],
    outro:
      "When done, list each pin number with the file(s) you changed, then check desktop (1280px+) and mobile (375px) viewports.",
  },
  claude: {
    label: "Claude Code",
    heading: "Claude Code Fix Request",
    intro: [
      "> Run this from your project folder in Claude Code.",
      "",
      "First find the files that render this screen (search for visible text from the pins). Then fix every **Open** pin below with focused edits. Do not touch unrelated files.",
    ],
    outro:
      "After editing, run the project's existing lint or test command if there is one, then summarise the change for each pin number. Verify desktop (1280px+) and mobile (375px) viewports.",
  },
  lovable: {
    label: "Lovable / Bolt",
    heading: "Lovable / Bolt Change Request",
    intro: [
      "> Paste into the Lovable or Bolt chat for this project.",
      "",
      "Make only the visual and copy changes listed below for every **Open** pin. Keep the current layout, pages, and components. Do not regenerate the page or change unrelated sections.",
    ],
    outro: "Keep the result responsive on desktop (1280px+) and mobile (375px).",
  },
  markdown: {
    label: "Plain Markdown",
    heading: "Visual UI Fix Request",
    intro: [
      "Please inspect the annotated UI items below and apply clean, responsive fixes for every **Open** pin:",
    ],
    outro:
      "After making the changes, verify both desktop (1280px+) and mobile (375px) viewports.",
  },
};

export const AI_TARGET_ORDER = ["cursor", "claude", "lovable", "markdown"];

export function buildAiFixPrompt(
  board,
  { isPro = false, freeLimit = 5, target = "cursor" } = {}
) {
  const tool = AI_TARGETS[target] || AI_TARGETS.cursor;
  const pins = board.pins || [];
  const totalCount = pins.length;
  const visiblePins = isPro ? pins : pins.slice(0, freeLimit);
  const truncated = !isPro && totalCount > freeLimit;

  const lines = [
    `# ${tool.heading} — ${board.name}`,
    "",
  ];
  if (tool !== AI_TARGETS.markdown) {
    lines.push(`- **Target Tool:** ${tool.label}`);
  }
  lines.push(
    `- **Reference Viewport:** ${board.imageWidth || 1280} × ${board.imageHeight || 800} px`,
    `- **Pins Included:** ${visiblePins.length}${truncated ? ` of ${totalCount} (Free tier caps at ${freeLimit} pins; unlock Pro for all pins)` : ""}`,
    `- **Coordinate System:** Normalized \`(x%, y%)\` from top-left of screenshot`,
    "",
    ...tool.intro,
    ""
  );

  if (visiblePins.length === 0) {
    lines.push("_No pins placed on this board yet._");
  } else {
    const priorityOrder = { Bug: 0, Copy: 1, Visual: 2 };
    const numbered = visiblePins.map((pin, idx) => ({ ...pin, number: idx + 1 }));
    numbered.sort((a, b) => {
      if (a.status !== b.status) return a.status === "Open" ? -1 : 1;
      return (priorityOrder[a.priority] ?? 9) - (priorityOrder[b.priority] ?? 9);
    });

    numbered.forEach((pin) => {
      const pxX = Math.round(((pin.xPct || 0) / 100) * (board.imageWidth || 1280));
      const pxY = Math.round(((pin.yPct || 0) / 100) * (board.imageHeight || 800));
      const statusBadge = pin.status === "Approved" ? "Approved ✓" : "Open";
      lines.push(
        `### Pin #${pin.number} — [${pin.priority}] ${pin.title || "Untitled feedback"} (${statusBadge})`
      );
      lines.push(
        `- **Location:** \`(${Number(pin.xPct).toFixed(1)}%, ${Number(pin.yPct).toFixed(1)}%)\` (~${pxX}px, ${pxY}px)`
      );
      lines.push(`- **Details:** ${pin.note?.trim() || "Review and refine this element."}`);
      lines.push("");
    });
  }

  lines.push(tool.outro);
  return {
    text: lines.join("\n"),
    includedCount: visiblePins.length,
    totalCount,
    truncated,
    targetLabel: tool.label,
  };
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not load board image for export."));
    img.src = src;
  });
}

function wrapText(ctx, text, maxWidth) {
  const words = String(text || "").split(/\s+/);
  const lines = [];
  let line = "";
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines.length ? lines : [""];
}

export async function renderAnnotatedPngBlob(board, { isPro = false } = {}) {
  const img = await loadImage(board.imageDataUrl);
  const imgW = img.naturalWidth || board.imageWidth || 1280;
  const imgH = img.naturalHeight || board.imageHeight || 800;

  const pins = board.pins || [];
  const pad = 28;
  const legendHeaderH = 44;
  const rowH = 38;
  const legendH = pins.length > 0 ? legendHeaderH + pins.length * rowH + 24 : 68;

  const canvas = document.createElement("canvas");
  canvas.width = imgW;
  canvas.height = imgH + legendH;
  const ctx = canvas.getContext("2d");

  // Draw base image
  ctx.fillStyle = "#0b111e";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, imgW, imgH);

  // Draw pin markers scaled cleanly to image size
  const radius = Math.max(15, Math.min(24, Math.round(imgW * 0.015)));
  const fontSize = Math.max(13, Math.round(radius * 0.85));

  pins.forEach((pin, idx) => {
    const px = (pin.xPct / 100) * imgW;
    const py = (pin.yPct / 100) * imgH;
    const fill =
      pin.status === "Approved"
        ? APPROVED_COLOR
        : PRIORITY_COLORS[pin.priority] || "#38bdf8";

    // Shadow ring
    ctx.save();
    ctx.shadowColor = "rgba(0, 0, 0, 0.55)";
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 3;

    ctx.beginPath();
    ctx.arc(px, py, radius, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#ffffff";
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = "#08101c";
    ctx.font = `800 ${fontSize}px system-ui, -apple-system, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(idx + 1), px, py + 1);
  });

  // Subtle corner watermark on Free tier; completely unbranded on Pro
  if (!isPro) {
    const wmText = "Annotated with PinRelay · https://arunomaxlabs.com/pinrelay/";
    ctx.font = "600 13px system-ui, -apple-system, sans-serif";
    const textW = ctx.measureText(wmText).width;
    const boxW = textW + 20;
    const boxH = 26;
    const bx = imgW - boxW - 14;
    const by = imgH - boxH - 14;
    ctx.fillStyle = "rgba(11, 17, 30, 0.78)";
    ctx.fillRect(bx, by, boxW, boxH);
    ctx.strokeStyle = "rgba(245, 158, 11, 0.45)";
    ctx.lineWidth = 1;
    ctx.strokeRect(bx, by, boxW, boxH);
    ctx.fillStyle = "#fde68a";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(wmText, bx + 10, by + boxH / 2);
  }

  // Bottom legend panel
  ctx.fillStyle = "#121b2e";
  ctx.fillRect(0, imgH, imgW, legendH);
  ctx.fillStyle = "#263859";
  ctx.fillRect(0, imgH, imgW, 2);

  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#eef2ff";
  ctx.font = "700 17px system-ui, -apple-system, sans-serif";
  ctx.fillText(`${board.name} — Pin Legend (${pins.length} pins)`, pad, imgH + 26);

  if (pins.length === 0) {
    ctx.fillStyle = "#98a7c7";
    ctx.font = "400 14px system-ui, -apple-system, sans-serif";
    ctx.fillText("No feedback pins placed yet.", pad, imgH + 50);
  } else {
    pins.forEach((pin, idx) => {
      const y = imgH + legendHeaderH + idx * rowH + 18;
      const fill =
        pin.status === "Approved"
          ? APPROVED_COLOR
          : PRIORITY_COLORS[pin.priority] || "#38bdf8";

      ctx.beginPath();
      ctx.arc(pad + 11, y, 11, 0, Math.PI * 2);
      ctx.fillStyle = fill;
      ctx.fill();

      ctx.fillStyle = "#08101c";
      ctx.font = "800 12px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(String(idx + 1), pad + 11, y + 1);

      ctx.textAlign = "left";
      const statusText = pin.status === "Approved" ? "Approved ✓" : "Open";
      const summary = `[${pin.priority} · ${statusText}] ${pin.title || "Untitled"}${
        pin.note ? " — " + pin.note : ""
      }`;
      ctx.fillStyle = "#e2e8f0";
      ctx.font = "500 14px system-ui, -apple-system, sans-serif";
      const clipped = wrapText(ctx, summary, imgW - pad * 2 - 36)[0];
      ctx.fillText(
        clipped.length < summary.length ? `${clipped}…` : clipped,
        pad + 32,
        y + 1
      );
    });
  }

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("Could not encode PNG export."));
    }, "image/png");
  });
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function buildClientReviewHtml(board, { isPro = false } = {}) {
  const safeBoard = {
    name: board.name || "Design Review Board",
    imageDataUrl: board.imageDataUrl,
    imageWidth: board.imageWidth || 1280,
    imageHeight: board.imageHeight || 800,
    exportedAt: new Date().toISOString(),
    pins: (board.pins || []).map((p, idx) => ({
      number: idx + 1,
      xPct: Number(p.xPct) || 50,
      yPct: Number(p.yPct) || 50,
      title: p.title || `Pin #${idx + 1}`,
      note: p.note || "",
      comment: p.comment || "",
      priority: p.priority || "Visual",
      status: p.status === "Approved" ? "Approved" : "Open",
    })),
  };

  // Prevent script tag breakout and script-data escaped state inside inline JSON.
  // Escaping every "<" as \u003c keeps "<!--" and "<script" out of the tokenizer while
  // remaining valid JSON that decodes back to the original text.
  const serialized = JSON.stringify(safeBoard).replace(/</g, "\\u003c");
  const title = escapeHtml(safeBoard.name);
  const footerNote = isPro
    ? "Standalone Client Review Pack · Zero login required"
    : "Generated with PinRelay (Free Preview) · https://arunomaxlabs.com/pinrelay/";

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${title} — Client Review</title>
<style>
  :root{--bg:#0b111e;--surface:#121b2e;--border:#263859;--text:#eef2ff;--muted:#98a7c7;--accent:#38bdf8;--good:#22c55e;--warn:#f59e0b;--bad:#ef4444;}
  *{box-sizing:border-box}body{margin:0;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:var(--bg);color:var(--text);line-height:1.45}
  .wrap{max-width:1200px;margin:0 auto;padding:16px}
  .bar{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;background:var(--surface);border:1px solid var(--border);border-radius:12px;padding:14px 16px;margin-bottom:16px}
  .bar h1{margin:0;font-size:1.15rem}.bar p{margin:2px 0 0;color:var(--muted);font-size:0.82rem}
  .btn{border:1px solid var(--border);background:#18253d;color:var(--text);border-radius:8px;padding:8px 12px;font-size:0.84rem;font-weight:600;cursor:pointer}
  .btn-ok{background:var(--good);color:#041b0b;border-color:var(--good)}
  .grid{display:grid;grid-template-columns:minmax(0,1fr) 340px;gap:16px;align-items:start}
  .stage{position:relative;background:var(--surface);border:1px solid var(--border);border-radius:12px;overflow:hidden}
  .stage img{display:block;width:100%;height:auto}
  .pin{position:absolute;transform:translate(-50%,-50%);width:28px;height:28px;border-radius:50%;border:2px solid #fff;font-weight:800;font-size:0.8rem;color:#08101c;display:grid;place-items:center;cursor:pointer;box-shadow:0 3px 10px rgba(0,0,0,0.45)}
  .pin.active{outline:3px solid #fff;transform:translate(-50%,-50%) scale(1.16)}
  .panel{background:var(--surface);border:1px solid var(--border);border-radius:12px;padding:14px;display:flex;flex-direction:column;gap:10px}
  .item{background:var(--bg);border:1px solid var(--border);border-radius:10px;padding:10px;cursor:pointer}
  .item.active{border-color:var(--accent)}
  .item-head{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:4px}
  .tag{font-size:0.72rem;font-weight:700;padding:2px 7px;border-radius:999px;background:#18253d;color:var(--muted)}
  .note{font-size:0.82rem;color:var(--muted);margin:4px 0 8px}
  .comment-label{font-size:0.75rem;color:var(--muted);margin:2px 0 4px;display:block}
  .client-comment{display:block;width:100%;min-height:54px;resize:vertical;margin:0 0 8px;padding:8px;border:1px solid var(--border);border-radius:8px;background:var(--surface);color:var(--text);font:inherit;font-size:0.82rem}
  .client-comment::placeholder{color:var(--muted)}
  .foot{margin-top:16px;font-size:0.75rem;color:var(--muted);text-align:center}
  @media(max-width:860px){.grid{grid-template-columns:1fr}}
</style>
</head>
<body>
<div class="wrap">
  <div class="bar">
    <div>
      <h1 id="boardTitle">${title}</h1>
      <p id="boardStats">Click any pin to review and toggle Approved ✓</p>
    </div>
    <button type="button" id="copySummaryBtn" class="btn btn-ok">Copy Approved Summary</button>
  </div>
  <div class="grid">
    <div class="stage" id="stage">
      <img id="boardImg" alt="Annotated mockup">
      <div id="pinsLayer"></div>
    </div>
    <aside class="panel" id="listPanel"></aside>
  </div>
  <div class="foot">${escapeHtml(footerNote)}</div>
</div>
<script id="board-data" type="application/json">${serialized}</script>
<script>
(function(){
  const board = JSON.parse(document.getElementById("board-data").textContent);
  const colors = { Bug: "#ef4444", Copy: "#38bdf8", Visual: "#f59e0b" };
  let active = board.pins.length ? 0 : -1;
  document.getElementById("boardImg").src = board.imageDataUrl;
  function render(){
    const approved = board.pins.filter(p => p.status === "Approved").length;
    document.getElementById("boardStats").textContent = approved + " of " + board.pins.length + " pins approved · Zero-login client review";
    const layer = document.getElementById("pinsLayer");
    const list = document.getElementById("listPanel");
    layer.replaceChildren();
    list.replaceChildren();
    board.pins.forEach((p, idx) => {
      const col = p.status === "Approved" ? "#22c55e" : (colors[p.priority] || "#38bdf8");
      const dot = document.createElement("button");
      dot.type = "button";
      dot.className = "pin" + (idx === active ? " active" : "");
      dot.style.left = p.xPct + "%";
      dot.style.top = p.yPct + "%";
      dot.style.background = col;
      dot.textContent = String(p.number);
      dot.addEventListener("click", () => { active = idx; render(); });
      layer.appendChild(dot);

      const card = document.createElement("div");
      card.className = "item" + (idx === active ? " active" : "");
      const head = document.createElement("div");
      head.className = "item-head";
      const strong = document.createElement("strong");
      strong.textContent = "#" + p.number + " " + p.title;
      const tag = document.createElement("span");
      tag.className = "tag";
      tag.textContent = p.priority + " · " + (p.status === "Approved" ? "Approved ✓" : "Open");
      head.append(strong, tag);
      const note = document.createElement("p");
      note.className = "note";
      note.textContent = p.note || "No extra notes.";
      const commentLabel = document.createElement("label");
      commentLabel.className = "comment-label";
      commentLabel.textContent = "Client comment (optional)";
      const comment = document.createElement("textarea");
      comment.className = "client-comment";
      comment.rows = 2;
      comment.placeholder = "Add feedback or a reply…";
      comment.value = p.comment || "";
      comment.setAttribute("aria-label", "Client comment for pin " + p.number);
      comment.addEventListener("input", () => { p.comment = comment.value; });
      comment.addEventListener("click", ev => ev.stopPropagation());
      commentLabel.appendChild(comment);
      const toggle = document.createElement("button");
      toggle.type = "button";
      toggle.className = p.status === "Approved" ? "btn btn-ok" : "btn";
      toggle.textContent = p.status === "Approved" ? "Approved ✓ (Undo)" : "Mark Approved ✓";
      toggle.addEventListener("click", (ev) => {
        ev.stopPropagation();
        p.status = p.status === "Approved" ? "Open" : "Approved";
        render();
      });
      card.append(head, note, commentLabel, toggle);
      card.addEventListener("click", () => { active = idx; render(); });
      list.appendChild(card);
    });
  }
  document.getElementById("copySummaryBtn").addEventListener("click", async () => {
    const lines = ["Client Review Sign-Off — " + board.name, ""];
    board.pins.forEach(p => {
      lines.push("#" + p.number + " [" + p.status + "] (" + p.priority + ") " + p.title + (p.note ? " — " + p.note : "") + (p.comment ? " — Client comment: " + p.comment : ""));
    });
    const text = lines.join("\\n");
    try {
      await navigator.clipboard.writeText(text);
      document.getElementById("copySummaryBtn").textContent = "Copied Summary ✓";
      setTimeout(() => { document.getElementById("copySummaryBtn").textContent = "Copy Approved Summary"; }, 2500);
    } catch {
      window.prompt("Copy your review summary:", text);
    }
  });
  render();
})();
</script>
</body>
</html>`;
}

export function slugifyFilename(name) {
  return (
    String(name || "pinrelay-board")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48) || "pinrelay-board"
  );
}
