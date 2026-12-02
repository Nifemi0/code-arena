// Live room viewer: open index.html?room=<id> to watch an agent room on
// Gno.land testnet as it is played. It reads the room's inputs from the chain
// every few seconds and plays each round as soon as the chain has it.
(function (root) {
  "use strict";
  const RPC = "https://rpc.onyx.testnets.gno.land:443";
  const REALM = "gno.land/r/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/rooms" + ({ "1": "", "2": "/v2", "3": "/v3" }[root.ROOMS_VER] ?? "/v4");

  async function qevalAt(realm, expr) {
    const data = btoa(realm + "." + expr);
    const res = await fetch(RPC, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "abci_query", params: { path: "vm/qeval", data } }),
    });
    const j = await res.json();
    const base = j.result && j.result.response && j.result.response.ResponseBase;
    if (!base || base.Error) {
      const log = (base && base.Log) || "";
      throw new Error(/not found|no room|out of range|index/i.test(log) ? "no such room" : "the chain refused the read");
    }
    const raw = new TextDecoder().decode(Uint8Array.from(atob(j.result.response.ResponseBase.Data), (c) => c.charCodeAt(0)));
    const m = raw.match(/^\("([\s\S]*)" string\)/);
    if (!m) throw new Error("bad reply: " + raw.slice(0, 120));
    return JSON.parse(JSON.parse('"' + m[1] + '"'));
  }

  const qeval = (expr) => qevalAt(REALM, expr);

  // fetch returns the room's state and inputs so far.
  async function fetchRoom(id) {
    const [state, inputs] = await Promise.all([qeval(`StateJSON(${id})`), qeval(`InputsJSON(${id})`)]);
    return { state, inputs };
  }

  root.LiveRoom = { fetchRoom, qevalAt, RPC, REALM };
})(window);
