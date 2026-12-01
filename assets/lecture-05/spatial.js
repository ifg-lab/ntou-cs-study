"use strict";

(() => {
  const { register, step, select, text, box, label, line, choice, activityFor, raise, mix, board, send } = StudySpatialScenes;
  const packetFor = id => Chapter04PacketTraces.find(item => item.concept === id);
  const layers = {
    "應用資料": ["app", "gold", 5.7, 2.75, 1.39],
    TCP: ["tcp", "violet", 7.1, 3.08, .58],
    IPv4: ["ip", "blue", 8.7, 3.49, -.42],
    Ethernet: ["eth", "mint", 10.3, 3.96, -1.31],
    FCS: ["fcs", "rose", 2.1, 1.22, 1.96]
  };

  register("packet-layers","lecture-05",100,"packet-wrap-unwrap","把同一個封包逐層拆開","TCP/IP 封裝",
    "封裝一份 HTTP 資料並跟著它過路由器。點不同層，比對 MAC、IP、TTL 與 TCP 連接埠。", () => {
      const events = packetFor("packet-wrap-unwrap").modes[0].events();
      return events.map((event,index) => {
        const previous = events[index-1];
        const inspect = event.layers.map(item => choice(layers[item.name][0],item.name,
          item.fields.map(field => [field.label,field.value])));
        const hop = [["送出端","用戶端"],["途中","路由器"],["接收端","網站"]].find(([phase]) => phase === event.phase)?.[1];
        return step(event.phase,event.title,event.note,[["所在裝置",hop],["目前堆疊",event.layers.map(item => item.name).join(" ／ ")]],(t,selected) => {
          const v = board([box([0,-1.10,0],[12.6,.27,7.05],"dim",{base:true})],
            [label([0,-.50,4.10],event.phase+" · "+hop,"text",{badge:true})]);
          const present = new Set(event.layers.map(item => item.name));
          for (const [x,z] of [[-5.68,-2.94],[5.68,-2.94],[-5.68,2.94],[5.68,2.94]])
            v.lines.push(line([[x,-.90,z],[x,2.95,z]],"neutral",{quiet:true,dashed:true}));
          function slab(item, alpha, offset, retiring = false) {
            const [id,hue,w,d,z] = layers[item.name];
            const selectedLayer = !retiring && id === selected;
            const x = id === "fcs" ? 4.8 : 0;
            // Panels are exploded along depth to keep their exposed headers reachable.
            const rise = id === "fcs" ? 1.33 : (w - 5.1) * .50;
            const at = [x, rise + (selectedLayer ? .15 : 0) + offset, z];
            v.boxes.push(box(at,[w,.36,d],hue,{id:retiring ? null : id,alpha,active:selectedLayer}));
            if (!retiring) v.labels.push(label([x,at[1]+.22,z+d * .28],item.name,hue,{id,badge:true,small:true,primary:selectedLayer}));
          }
          for (const item of previous?.layers ?? []) if (!present.has(item.name) && t < .98) slab(item,1-t,1.5*t,true);
          for (const item of event.layers) {
            const changed = previous && (!previous.layers.some(layer => layer.name === item.name) || index === 4 && item.name === "Ethernet");
            slab(item,1,changed ? (1-t)*1.35 : 0);
          }
          return v;
        },inspect,"點開一層檢查標頭");
      });
    },{ yaw:-.24,pitch:.43,mobilePitch:.48 });

  const devices = {
    client: [[-6.45,0,2.54],"宿舍筆電","輸入網址、提出 DNS 查詢與 HTTP 請求","192.0.2.10","gold"],
    resolver: [[-2.75,0,-.48],"DNS 解析器","先查看快取，必要時查詢其他 DNS 伺服器","192.0.2.53","blue"],
    root: [[-6.2,0,-3.65],"根伺服器","提供 .com 名稱伺服器的線索","—","blue"],
    tld: [[.85,0,-3.65],".com 伺服器","提供 example.com 的權威伺服器線索","—","violet"],
    authority: [[6.38,0,-2.95],"權威伺服器","回覆 example.com 的 A 記錄","—","blue"],
    gateway: [[.05,0,3.10],"校園閘道","把封包送往其他網路，接著沿 ISP 路徑轉送","192.0.2.1","violet"],
    server: [[6.47,0,2.13],"網站伺服器","建立連線，回應 HTTP 請求","198.51.100.24","mint"]
  };

  function device(v, id, active) {
    const [[x,,z],name,,,hue] = devices[id];
    const at = (dx,y,dz) => [x+dx,y,z+dz];
    v.boxes.push(box(at(0,-1.03,0),[2.55,.38,1.8],"dim",{id,base:true}));
    if (id === "client") {
      v.boxes.push(box(at(0,-.58,.13),[1.94,.18,1.18],hue,{id,active}),
        box(at(0,.1,-.43),[1.86,1.17,.16],hue,{id,active}),
        box(at(0,.1,-.32),[1.55,.85,.06],"dim",{id}),
        box(at(0,-.44,.05),[1.5,.055,.56],"neutral",{id}));
    } else if (id === "gateway") {
      v.boxes.push(box(at(0,-.40,0),[1.88,.55,1.15],hue,{id,active}));
      for (const dx of [-.66,-.22,.22,.66]) v.boxes.push(box(at(dx,-.35,.60),[.18,.13,.055],"mint",{id}));
      for (const dx of [-.7,.7]) v.boxes.push(box(at(dx,.12,-.34),[.08,1.05,.08],hue,{id}));
    } else {
      for (const rack of id === "server" ? [-.52,.52] : [0]) {
        v.boxes.push(box(at(rack,.05,0),[.88,1.63,1.08],hue,{id,active}));
        for (const y of [-.45,-.02,.42])
          v.boxes.push(box(at(rack,y,.58),[.7,.19,.10],y === .42 ? "mint" : "dim",{id}));
      }
    }
    v.labels.push(label(at(0,-.18,1.28),name,hue,{id,badge:true,small:true,primary:active,offset:6}));
  }

  register("web-city","lecture-05",86,"web-packet-journey","從宿舍筆電追到網頁伺服器","網頁請求",
    "從筆電拉遠到校園網路，追蹤 DNS、TCP、TLS 和 HTTP。點裝置可以查看它在這一步的角色。", ({ scenario }) => {
      const lab = packetFor("web-packet-journey");
      const events = lab.modes[Number(scenario)].events();
      const nodes = Object.keys(devices);
      const hues = { DNS:"blue",TCP:"gold",TLS:"violet",HTTP:"mint" };
      return events.map((event,index) => {
        const hue = hues[event.phase] ?? "gold";
        const path = event.path.map(id => raise(devices[id][0],.95));
        const route = event.path.map(id => devices[id][1]).join(" → ");
        const inspect = nodes.map(id => {
          const [,name,job,address] = devices[id];
          const role = event.path[0] === id ? "送出" : event.path.at(-1) === id ? "接收" : event.path.includes(id) ? "轉送" : "待機";
          return choice(id,name,[["角色",job],["本例 IPv4",address],["此步",role]]);
        });
        return step(event.phase,event.title,event.note,[["封包／動作",event.label],["路徑",route || "尚未送出"],
          ...(event.summary ? [["目前結果",event.summary]] : [])],(t,selected) => {
          const visible = index === 0 && selected === "client" ? ["client","resolver","gateway"] : nodes;
          const v = board();
          for (const [a,b] of lab.graph.links) if (visible.includes(a) && visible.includes(b)) {
            const ground = [a,b].map(id => raise(devices[id][0],-1.02));
            v.lines.push(line(ground,"blue",{quiet:true,dashed:true}));
            if (a === "gateway" && b === "server") v.labels.push(label(mix(ground[0],ground[1],.5),"ISP 路徑","text",{small:true,offset:9}));
          }
          for (const id of visible) device(v,id,event.path.includes(id) || id === selected);
          send(v,path,event.label,hue,t);
          if (index <= 1 && selected === "client") {
            const tZoom = index === 0 ? 0 : t;
            v.focus = mix([-3.65,0,1.2],[0,0,0],tZoom);
            v.magnification = 1.30-.30*tZoom;
          }
          return v;
        },inspect,"點選裝置");
      });
    },{ fields:[select("scenario","查詢情境",[[0,"HTTPS · DNS 快取未命中"],[1,"HTTPS · DNS 快取命中"],[2,"HTTP 明文 · 快取命中"]])],
      yaw:-.14,mobilePitch:.81 });

  register("cidr-slicer","lecture-05",68,"cidr-mask","用位元切片找 CIDR 網段","IPv4 前綴",
    "拖動分界，把四組八位元分成前綴和主機部分。輸入第二個 IP，檢查兩者是否共用相同網路前綴。", ({ ip,candidate,prefix,helpers }) => {
      const p = Number(prefix);
      const result = activityFor("lecture-05","cidr-mask").run({ip,prefix},helpers);
      const comparison = helpers.subnetResult(candidate,p);
      if (!result.bits || !comparison) {
        return [step("輸入","請檢查兩個 IPv4 位址","每個位址由四組 0 到 255 的整數組成，例如 200.23.17.4。修改後按「套用輸入」。",[],
          () => board([], [label([0,.5,0],"IPv4 · a.b.c.d","rose",{badge:true})]))];
      }
      const source = result.bits.address, subnet = helpers.subnetResult(source,p);
      const binary = address => address.trim().split(".").map(n => Number(n).toString(2).padStart(8,"0")).join("");
      const original = binary(source), other = binary(candidate);
      const same = subnet.network === comparison.network;
      const stages = [
        ["展開位址","四組十進位數各展開成 8 個位元","亮色網路位元從第一組最左邊開始數。拖前綴滑桿看分界移動。",original],
        ["對照遮罩","遮罩前 "+p+" 個位元為 1","遮罩中的 1 保留對應的網路位元。其他位置用來識別這個子網內的位址。",binary(subnet.mask)],
        ["按位元 AND","做 AND 後得到 "+subnet.network,"保留網路位元，把主機部分清為 0。這個結果就是此網段的起始位址。",binary(subnet.network)],
        ["比較第二個 IP",same ? "兩個位址共用相同網路前綴" : "兩個位址的網路前綴不同",
          "比較兩個位址的前 "+p+" 位。粉紅位元代表同一位置有不同的值。",other]
      ];
      return stages.map(([phase,title,note,bits],phaseIndex) => step(phase,title,note,[["遮罩",subnet.mask],...result.facts,
        ...(phaseIndex === 3 ? [["第二個網路位址",comparison.network+"/"+p],["比較",same ? "相同前綴" : "不同前綴"]] : [])],t => {
        const v = board([], [label([-3.65,-.27,3.55],"網路前綴 · "+p+" 位","mint",{badge:true,small:true}),
          label([3.65,-.27,3.55],"主機部分 · "+(32-p)+" 位","blue",{badge:true,small:true})]);
        for (let octet = 0; octet < 4; octet++) {
          const z = (octet-1.5)*1.65;
          v.boxes.push(box([0,-1.01,z],[13.5,.24,1.34],"dim",{base:true}));
          v.labels.push(label([-7.65,-.34,z],"第 "+(octet+1)+" 組","text",{small:true,badge:true}));
        }
        for (let i = 0; i < 32; i++) {
          const networkBit = i < p, difference = phaseIndex === 3 && networkBit && other[i] !== original[i];
          const at = [(i%8-3.5)*1.61, -.15, (Math.floor(i/8)-1.5)*1.65];
          if (phaseIndex === 2 && !networkBit) at[1] -= .35*t;
          v.boxes.push(box(at,[1.30,networkBit ? .7 : .46,1.08],difference ? "rose" : networkBit ? "mint" : "blue",{active:difference || i === p-1}));
          v.labels.push(label(raise(at,.49),bits[i],"text",{small:true}));
        }
        const x = (p === 32 ? 4 : p%8-4)*1.61, z = (Math.min(3,Math.floor(p/8))-1.5)*1.65;
        v.lines.push(line([[x,.08,z-.70],[x,1.04,z-.70],[x,1.04,z+.70]],"gold",{glow:true}));
        v.labels.push(label([x,1.25,z-.62],"/"+p,"gold",{badge:true,small:true,primary:true}));
        return v;
      }));
    },{ fields:[text("ip","IPv4 位址","200.23.17.4",15),{id:"prefix",label:"網路前綴",type:"range",value:23,min:0,max:32},
      text("candidate","比較另一個 IP","200.23.16.1",15)],yaw:-.12,mobileYaw:0,mobilePitch:.94 });
})();
