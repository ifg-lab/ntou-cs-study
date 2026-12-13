"use strict";

const StudyNetworkStudio = (() => {
  const addresses = {
    pc: "10.0.0.20", local: "10.0.0.30", router: "10.0.0.1",
    dhcp: "10.0.0.2", dns: "10.0.1.53", web: "10.0.2.80"
  };
  const devices = [
    ["pc", "用戶端", 116, 219, "pc"], ["local", "同網段主機", 116, 88, "pc"],
    ["lan", "交換器", 285, 158, "switch"], ["dhcp", "DHCP", 285, 275, "server"],
    ["router", "預設閘道", 485, 158, "router"], ["dns", "DNS", 695, 81, "server"],
    ["web", "網站伺服器", 695, 243, "server"]
  ];
  const links = [["pc","lan"],["local","lan"],["dhcp","lan"],["lan","router"],["router","dns"],["router","web"]];
  const scenarios = [
    { id: "gateway", label: "跨網段不通", cable: true, ip: "10.0.0.20", gateway: "10.0.0.254", dns: "10.0.1.53",
      task: "先探測同網段主機，再開啟網頁。找出兩次封包路徑差在哪裡。", hint: "檢查 ARP 正在詢問的位址，再和拓樸中的預設閘道對照。" },
    { id: "dns", label: "名稱查不到", cable: true, ip: "10.0.0.20", gateway: "10.0.0.1", dns: "10.0.1.54",
      task: "比較直接連網站 IP 與輸入網址的結果。找出兩種操作在哪一步分開。", hint: "直接使用 IP 時會略過名稱解析。核對 DNS 查詢的目的 IP。" },
    { id: "cable", label: "網路線沒接上", cable: false, ip: "", gateway: "", dns: "",
      task: "讓用戶端取得網路設定，並成功載入網頁。", hint: "先觀察 DHCP Discover 有沒有經過交換器，修好鏈路後重新取得租約。" },
    { id: "sandbox", label: "自由操作", cable: true, ip: "10.0.0.20", gateway: "10.0.0.1", dns: "10.0.1.53",
      task: "依序比較 DHCP 廣播、同網段探測和跨網段 TCP 連線。也可以修改用戶端設定重新測試。", hint: "同網段和跨網段的目的 MAC 會不同，可以用檢查器比較。" }
  ];

  const MAC = { pc: "02:00:00:00:00:20", local: "02:00:00:00:00:30", router: "02:00:00:00:00:01", dhcp: "02:00:00:00:00:02" };
  const validIp = ip => /^(?:\d{1,3}\.){3}\d{1,3}$/.test(ip) && ip.split(".").every(block => Number(block) <= 255 && String(Number(block)) === block);
  const localAddress = ip => validIp(ip) && ip.startsWith("10.0.0.") && +ip.split(".").at(-1) > 0 && +ip.split(".").at(-1) < 255;

  function trace(action, config) {
    const result = [];
    let switchTable = {}, arpTable = {}, lease = false, delivered = false;
    function add(protocol, title, text, path = [], fields = [], status = "flow") {
      for (let i=0;i<path.length;i++) {
        if (path[i+1]!=="lan" || !MAC[path[i]]) continue;
        switchTable = { ...switchTable, [MAC[path[i]]]: devices.find(([id])=>id===path[i])[1] };
      }
      result.push({ protocol, title, text, path, fields, status, switchTable, arpTable });
    }
    const fail = (protocol, title, text, fields = [], path = []) => add(protocol, title, text, path, fields, "stop");
    if (!config.cable) {
      fail("鏈路", "用戶端未接上交換器", "訊號留在用戶端。沒有可用鏈路，廣播和單播都無法送出。", [["用戶端連接埠", "未連線"]], ["pc"]);
      return { result, lease, delivered };
    }
    if (action === "dhcp") {
      add("DHCP", "Discover · 尋找伺服器", "用戶端還沒有可用位址，用廣播尋找 DHCP 伺服器。交換器將廣播送往同一個廣播網域。", ["pc","lan","dhcp"],
        [["來源／目的 IP","0.0.0.0 → 255.255.255.255"],["來源／目的 UDP 埠","68 → 67"],["目的 MAC","FF:FF:FF:FF:FF:FF"]]);
      add("DHCP", "Offer · 提供租約", "DHCP 伺服器提供可用位址，並附上遮罩、閘道和 DNS 的建議設定。", ["dhcp","lan","pc"], [["提供的位址","10.0.0.20/24"],["下一跳",addresses.router]]);
      add("DHCP", "Request · 請求套用", "用戶端以廣播告知它選了哪一份租約。", ["pc","lan","dhcp"], [["請求位址",addresses.pc]]);
      add("DHCP", "ACK · 租約成立", "已收到伺服器確認。將租約套用到用戶端後，就能用這組設定傳送封包。", ["dhcp","lan","pc"],
        [["位址與遮罩","10.0.0.20/24"],["預設閘道",addresses.router],["DNS",addresses.dns]], "success");
      return { result, lease: true, delivered };
    }
    if (!localAddress(config.ip) || [addresses.local,addresses.router,addresses.dhcp].includes(config.ip)) {
      fail("IPv4", "用戶端位址無法使用", "此拓樸的用戶端位於 10.0.0.0/24，且需要沒有被其他裝置使用的主機位址。可先向 DHCP 取得租約。", [["目前位址",config.ip || "尚未配置"]], ["pc"]);
      return { result, lease, delivered };
    }
    function nextHop(targetIp) {
      const same = localAddress(targetIp), destination = same ? targetIp : config.gateway;
      add("IPv4", same ? "目的地和我同網段" : "目的地在其他網段", same ? "比對 /24 前綴後，可在同一個 LAN 直接交付。"
        : "比對 /24 前綴後，先把乙太網路訊框交給預設閘道。IP 封包的目的位址依然是遠端主機。", ["pc"],
        [["我的位址",config.ip+"/24"],["目的 IP",targetIp],["下一跳",destination || "未設定"]]);
      if (!localAddress(destination)) {
        fail("IPv4", "沒有可用的下一跳", "閘道要能從這個 LAN 直接到達。檢查設定或重新向 DHCP 取得租約。", [["設定的閘道",destination || "未設定"]], ["pc"]);
        return false;
      }
      const expected = same ? "local" : "router";
      const endpoint = Object.keys(MAC).find(id => (id === "pc" ? config.ip : addresses[id]) === destination);
      const shown = endpoint ?? expected;
      if (arpTable[destination] && addresses[expected] === destination) return true;
      add("ARP", "廣播詢問下一跳的 MAC", "各連接埠都可能收到廣播。擁有這個 IP 的裝置才會回覆。", ["pc","lan",shown],
        [["詢問 IP",destination],["目的 MAC","FF:FF:FF:FF:FF:FF"]]);
      if (!endpoint || endpoint === "pc") {
        fail("ARP", "下一跳沒有回覆", "這個 LAN 上沒有裝置負責此下一跳位址。封包還沒離開區域網路。", [["等待回覆",destination],["ARP 快取","沒有這個位址的項目"]], ["pc"]);
        return false;
      }
      arpTable = { ...arpTable, [destination]: MAC[endpoint] };
      add("ARP", "找到下一跳的 MAC", "回覆以單播送回用戶端。交換器從來源 MAC 學到回覆者的連接埠，用戶端將 IP 與 MAC 對應記到 ARP 快取。", [endpoint,"lan","pc"],
        [["回覆 IP",destination],["回覆 MAC",MAC[endpoint]]]);
      if (endpoint !== expected) {
        fail("IPv4", "下一跳沒有轉送到其他網段", "這個位址屬於同網段裝置，但它不是這個拓樸的路由器。請把預設閘道設為路由器的 LAN 介面。", [["收到訊框的裝置",devices.find(([id])=>id===endpoint)[1]]], ["pc","lan",endpoint]);
        return false;
      }
      return true;
    }

    if (action === "local") {
      if (nextHop(addresses.local)) {
        add("ICMP", "Echo Request · 探測同網段主機", "交換器以目的 MAC 轉送給同網段主機，經過的裝置中沒有路由器。", ["pc","lan","local"], [["目的 IP",addresses.local],["目的 MAC",MAC.local]]);
        add("ICMP", "Echo Reply · 同網段可達", "同網段主機送回回覆。這只確認到該主機的路徑。", ["local","lan","pc"], [], "success");
      }
      return { result, lease, delivered };
    }

    const remote = server => ["pc","lan","router",server];
    const back = server => remote(server).reverse();
    if (action === "web") {
      if (!validIp(config.dns) || (localAddress(config.dns))) {
        fail("DNS", "DNS 位址無法使用", "這個練習的 DNS 位於遠端網段。請核對伺服器位址。", [["設定的 DNS",config.dns || "未設定"]], ["pc"]);
        return { result, lease, delivered };
      }
      if (!nextHop(config.dns)) return { result, lease, delivered };
      add("DNS", "詢問 library.example.test 的 A 紀錄", "訊框先到預設閘道，再由路由器依目的 IP 送往 DNS 所在的網段。", config.dns===addresses.dns?remote("dns"):["pc","lan","router"],
        [["目的 IP",config.dns],["乙太網路下一跳 MAC",MAC.router],["目的 UDP 埠","53"]]);
      if (config.dns !== addresses.dns) {
        fail("DNS", "名稱查詢逾時", "本拓樸沒有 DNS 服務接收這個目的位址。沒有名稱解析結果，瀏覽器無法開始連網站。", [["查詢的 DNS",config.dns]], ["pc"]);
        return { result, lease, delivered };
      }
      add("DNS", "解析出網頁伺服器的位址", "此 DNS 已知 A 紀錄，回覆用戶端。", back("dns"), [["主機名稱","library.example.test"],["A 紀錄",addresses.web]]);
    }
    if (!nextHop(addresses.web)) return { result, lease, delivered };
    const tcp = [["用戶端／網站 TCP 埠","49152 ↔ 80"],["網站 IP",addresses.web]];
    add("TCP", "SYN · 請求建立連線", "用戶端向網站的 TCP 80 埠送出 SYN。", remote("web"), [...tcp,["旗標","SYN"]]);
    add("TCP", "SYN + ACK · 伺服器確認", "網站確認用戶端的 SYN，並送出自己的 SYN。", back("web"), [...tcp,["旗標","SYN, ACK"]]);
    add("TCP", "ACK · 雙方建立連線", "用戶端確認網站的 SYN。這次教材流程以明文 HTTP 觀察 HTTP 請求，略過 HTTPS 的 TLS 階段。", remote("web"), [...tcp,["旗標","ACK"]]);
    add("HTTP", "GET · 請求首頁", "瀏覽器沿著已建立的 TCP 連線請求首頁。", remote("web"),
      [["請求列","GET / HTTP/1.1"],["Host",action==="web"?"library.example.test":addresses.web]]);
    add("HTTP", "200 OK · 收到首頁", "伺服器沿 TCP 連線傳回網頁。至此完成從區域網路到 Web 服務的旅程。", back("web"), [["回應","HTTP/1.1 200 OK"]], "success");
    delivered = true;
    return { result, lease, delivered };
  }

  const icons = {
    pc: '<path d="m-28 0 31-16 27 14L0 14Z M-28 0v9L0 24 30 8V-2 M0 14v10 M-23-2v-28l26-14v28 M-23-30 3-16 30-30 3-44 M30-30v28 M-16-9v-17L3-36l17 9v16L0 0Z M-10 4l15 8m-8-12 15 8m-7-12 15 8"/>',
    switch: '<path d="m-34-3 32-18 34 17L0 15Z M-34-3v13L0 28l32-19V-4 M0 15v13 M5 18l4-3v5l-4 3Zm8-4 4-3v5l-4 3Zm8-4 4-3v5l-4 3Z"/>',
    router: '<path d="m-35-5 35-18 35 18L0 14Z M-35-5V7L0 25 35 7V-5 M0 14v11 M-12-5l24-5m-5-2 5 2-4 3M-9-9l21 7m-4-4 4 4-6 1 M-22-8v-22m44 22v-22"/>',
    server: '<path d="m-23-30 24-13 24 12L1-17Z M-23-30v44L1 27l24-14v-44 M1-17v44 M-23-16 1-3l24-14 M-23-1 1 12 25-2 M7-11l10-5M7 3l10-5M7 18l10-5"/>'
  };
  const point = id => devices.find(([node]) => node === id).slice(2,4);

  function render(root, mode, escape) {
    const scenario = scenarios.find(item => item.id === mode) ?? scenarios[0];
    let current = { result: [], lease: false, delivered: false }, step = 0, completed = false, timer = null;
    let selectedDevice = "pc";
    const stop = () => { clearInterval(timer); timer = null; };
    root.innerHTML = '<nav class="studio-choices" aria-label="排查情境">'+scenarios.map(item=>
      '<a class="utility" '+(item===scenario?'aria-current="page" ':'')+'href="#studio/network/'+item.id+'">'+item.label+'</a>').join("")+'</nav>'+
      '<p class="studio-task"><strong>任務</strong> '+scenario.task+'</p>'+
      '<div class="studio-network-layout"><section aria-label="網路拓樸" class="studio-map-panel"><svg class="studio-map" role="group" aria-labelledby="studio-map-title"></svg>'+
      '<div class="studio-actions" aria-label="封包測試"><button class="btn" data-run="web">開啟網頁</button><button class="utility" data-run="local">探測同網段</button><button class="utility" data-run="ip">直接連網站 IP</button><button class="utility" data-run="dhcp">要求 DHCP 租約</button></div>'+
      '<div class="studio-net-inline"><p data-network-summary aria-live="polite"></p><div class="studio-actions"><button class="utility" type="button" data-step="-1" aria-label="拓樸上一步">←</button><button class="utility" type="button" data-step="1" aria-label="拓樸下一步">下一步 →</button></div></div>'+
      '<div class="studio-device-detail"><p data-device-detail></p><button class="utility" data-plug-link type="button" hidden></button></div></section>'+
      '<aside class="studio-card" aria-label="用戶端設定"><h2>用戶端設定</h2><form class="studio-form"><label><input type="checkbox" name="cable" '+(scenario.cable?"checked":"")+'> 接上用戶端網路線</label><label>IPv4 位址 <small>固定遮罩 /24</small><input class="field" name="ip" maxlength="15" value="'+escape(scenario.ip)+'" spellcheck="false"></label><label>預設閘道<input class="field" name="gateway" maxlength="15" value="'+scenario.gateway+'" spellcheck="false"></label><label>DNS 伺服器<input class="field" name="dns" maxlength="15" value="'+scenario.dns+'" spellcheck="false"></label></form><details class="studio-hint"><summary>看提示</summary><p>'+scenario.hint+'</p></details><p data-net-complete role="status"></p></aside></div>'+
      '<div class="studio-trace-layout"><section class="studio-card"><h2>封包時間軸</h2><div class="studio-actions"><button data-step="-1" class="utility" disabled>上一步</button><button data-step="1" class="utility" disabled>下一步</button><button data-play class="utility" disabled>播放</button><button data-lease class="utility" hidden>套用 DHCP 租約</button></div><ol class="studio-trace" data-trace></ol></section>'+
      '<section class="studio-card studio-inspector" aria-label="封包檢查器"><h2>封包檢查器</h2><div aria-live="polite" data-inspector><p>先在拓樸下選擇一個測試。</p></div></section></div>'+
      '<details class="studio-card"><summary>對照講義與原題</summary><p><a href="#chapter-04/learn/devices/40">交換器 · p.40</a> · <a href="#chapter-04/learn/subnet/70">DHCP · p.70</a> · <a href="#chapter-04/learn/dns/75">DNS · p.75</a> · <a href="#past-exams/2026-quiz3/8">2026 第三次小考 · TCP/IP 四層</a></p><p>每次測試從空的 ARP 快取和 MAC 表開始。圖上廣播只強調與目前步驟相關的路徑。</p></details>';
    const read = () => {
      const { cable, ip, gateway, dns }=root.querySelector("form").elements;
      return { cable:cable.checked, ip:ip.value.trim(), gateway:gateway.value.trim(), dns:dns.value.trim() };
    };
    const table=(title, entries)=>'<h3>'+title+'</h3>'+(entries.length?'<dl>'+entries.map(([key,value])=>'<div><dt>'+escape(key)+'</dt><dd>'+escape(value)+'</dd></div>').join("")+'</dl>':"<p>尚無紀錄</p>");
    const compact=matchMedia("(max-width: 570px)");
    const vertical={pc:[74,91],local:[300,91],lan:[195,163],dhcp:[69,219],router:[282,223],dns:[112,344],web:[291,344]};
    const coordinates=id=>compact.matches?vertical[id]:point(id);
    function drawMap(){
      const map=root.querySelector(".studio-map");
      map.setAttribute("viewBox",compact.matches?"0 0 390 412":"0 0 800 340");
      map.innerHTML='<title id="studio-map-title">用戶端透過交換器和路由器連到 DNS 與網站</title><defs><pattern id="studio-grid" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20"/></pattern></defs><rect width="100%" height="100%" fill="url(#studio-grid)"/>'+
        (compact.matches?'<path class="studio-zone" d="M17 14H373V267H17Z M17 282H373V400H17Z"/><text x="26" y="33" class="studio-zone-label">LAN · 10.0.0.0/24</text><text x="26" y="302" class="studio-zone-label">遠端網段</text>':
          '<path class="studio-zone" d="M41 25H384V311H41Z M578 25H775V311H578Z"/><text x="58" y="45" class="studio-zone-label">LAN · 10.0.0.0/24</text><text x="594" y="45" class="studio-zone-label">遠端網段</text>')+
        links.map(([a,b])=>{const [x,y]=coordinates(a),[dx,dy]=coordinates(b);return '<line data-cable="'+a+'-'+b+'" x1="'+x+'" y1="'+y+'" x2="'+dx+'" y2="'+dy+'"/>';}).join("")+
        '<g data-map-path></g>'+devices.map(([id,name,,,type])=>'<g class="studio-device-port" data-node="'+id+'" role="button" tabindex="0" aria-label="檢查 '+name+'" transform="translate('+coordinates(id).join(" ")+')"><ellipse class="studio-device-shadow" cx="0" cy="10" rx="38" ry="22"/><g class="studio-device-icon">'+icons[type]+'</g><text text-anchor="middle" y="42">'+name+'</text><text class="studio-map-ip" text-anchor="middle" y="59" data-node-ip="'+id+'">'+(addresses[id]??"依 MAC 轉送")+'</text></g>').join("");
    }
    const refreshMap=()=>{drawMap();paint();};
    const deviceDetails = {
      pc: "用戶端是封包的起點。接好網路線後，可以用 DHCP 自動取得設定。",
      local: "同網段的測試主機。用戶端可以直接解析它的 MAC 並傳送，不需要經過路由器。",
      lan: "交換器從訊框的來源 MAC 學習連接埠，再依目的 MAC 決定轉送方向。",
      dhcp: "同網段 DHCP 伺服器會提供 IPv4、遮罩、預設閘道和 DNS 設定。",
      router: "路由器的 LAN 位址是 10.0.0.1。它依目的 IP 將封包轉送到 DNS 或 Web 網段。",
      dns: "此伺服器知道 library.example.test 對應的 IPv4 位址，透過 UDP 53 回覆名稱查詢。",
      web: "Web 伺服器位於另一個網段。建立 TCP 連線後會回覆 HTTP 請求。"
    };
    const prefersReduced = () => document.documentElement.dataset.reduceMotion==="true" || matchMedia("(prefers-reduced-motion: reduce)").matches;
    function paint() {
      const item=current.result[step], config=read();
      root.querySelector('[data-cable="pc-lan"]').classList.toggle("is-unplugged",!config.cable);
      root.querySelector('[data-node-ip="pc"]').textContent=config.ip||"未設定";
      root.querySelectorAll("[data-node]").forEach(node=>{
        node.classList.toggle("is-path",Boolean(item?.path.includes(node.dataset.node)));
        node.classList.toggle("is-selected",node.dataset.node===selectedDevice);
        node.setAttribute("aria-pressed",String(node.dataset.node===selectedDevice));
      });
      root.querySelector("[data-network-summary]").textContent=item?(step+1)+"／"+current.result.length+" · "+item.title:"點擊裝置可檢查它的作用。";
      const connector=root.querySelector("[data-plug-link]");
      connector.hidden=selectedDevice!=="pc";
      connector.textContent=config.cable?"拔開用戶端網路線":"接上用戶端網路線";
      root.querySelector("[data-device-detail]").textContent=deviceDetails[selectedDevice];
      const positions=item?.path.map(coordinates)??[];
      const path=positions.map(position=>position.join(",")).join(" ");
      const last=positions.at(-1);
      const route = root.querySelector("[data-map-path]");
      route.innerHTML=positions.length>1?'<polyline points="'+path+'"/>'+
        '<circle r="6" cx="'+last[0]+'" cy="'+last[1]+'"/>':"";
      if (positions.length>1 && !prefersReduced() && window.anime) {
        const token = route.querySelector("circle");
        token.setAttribute("cx", "0");
        token.setAttribute("cy", "0");
        const settle = () => {
          if (!token.isConnected) return;
          token.style.transform = "";
          token.setAttribute("cx", last[0]);
          token.setAttribute("cy", last[1]);
        };
        if (!StudyInterface.packet(route.querySelector("polyline"), token, settle)) settle();
      }
      root.querySelector("[data-trace]").innerHTML=current.result.map(({protocol,title,status},index)=>'<li><button type="button" data-jump="'+index+'" '+(index===step?'aria-current="step"':'')+'><span>'+protocol+'</span><strong>'+title+'</strong>'+(status==="stop"?'<small>阻斷</small>':status==="success"?'<small>完成</small>':"")+'</button></li>').join("");
      root.querySelectorAll("[data-step='-1']").forEach(button=>{button.disabled=step===0;});
      root.querySelectorAll("[data-step='1']").forEach(button=>{button.disabled=!item||step>=current.result.length-1;});
      const play=root.querySelector("[data-play]");
      play.disabled=!item||current.result.length<2||prefersReduced();
      play.textContent=timer?"暫停":"播放";
      root.querySelector("[data-lease]").hidden=!(current.lease && step===current.result.length-1);
      root.querySelector("[data-inspector]").innerHTML=item?'<p class="studio-kicker">'+item.protocol+' · '+(step+1)+'／'+current.result.length+'</p><h3>'+item.title+'</h3><p>'+item.text+'</p>'+
        (item.fields.length?table("封包欄位",item.fields):"")+'<details><summary>查看 ARP 快取與 MAC 位址表</summary>'+table("用戶端 ARP 快取",Object.entries(item.arpTable))+table("交換器 MAC 位址表",Object.entries(item.switchTable))+'</details>':'<p>先在拓樸下選擇一個測試。</p>';
      if(current.delivered && step===current.result.length-1) completed=true;
      root.querySelector("[data-net-complete]").textContent=completed?"已成功載入首頁。可以換一種故障繼續練習。":"";
    }
    root.querySelector("form").addEventListener("submit",event=>event.preventDefault());
    root.querySelector("form").addEventListener("change",()=>{stop();current={result:[]};step=0;completed=false;paint();});
    const chooseDevice=node=>{selectedDevice=node.dataset.node;paint();};
    root.querySelector(".studio-map").addEventListener("click",event=>{
      const node=event.target.closest("[data-node]");
      if(node) chooseDevice(node);
    });
    root.querySelector(".studio-map").addEventListener("keydown",event=>{
      const node=event.target.closest("[data-node]");
      if(!node||!["Enter"," "].includes(event.key))return;
      event.preventDefault();chooseDevice(node);
    });
    root.addEventListener("click",event=>{
      const button=event.target.closest("button"); if(!button)return;
      if(button.hasAttribute("data-plug-link")){
        root.querySelector("form").elements.cable.click();
        return;
      }
      if(button.hasAttribute("data-play")){
        if(timer){stop();paint();return;}
        if(step>=current.result.length-1)step=0;
        timer=setInterval(()=>{if(!root.isConnected||prefersReduced()){stop();return;}step++;if(step>=current.result.length-1)stop();paint();},1150);
        paint();return;
      }
      stop();
      if(button.dataset.run){current=trace(button.dataset.run,read());step=0;completed=false;}
      if(button.dataset.step)step+=Number(button.dataset.step);
      if(button.dataset.jump!==undefined)step=Number(button.dataset.jump);
      if(button.hasAttribute("data-lease")){
        const fields=root.querySelector("form").elements;
        fields.ip.value=addresses.pc;fields.gateway.value=addresses.router;fields.dns.value=addresses.dns;
        current={result:[{...current.result.at(-1),title:"租約已套用",text:"用戶端已套用位址、預設閘道和 DNS。接著試著開啟網頁。"}]};step=0;
      }
      paint();
      if(button.dataset.jump!==undefined) root.querySelector('[data-jump="'+step+'"]').focus();
    });
    compact.addEventListener("change",refreshMap);
    drawMap();
    paint();
    return ()=>{stop();compact.removeEventListener("change",refreshMap);};
  }
  return { render, trace };
})();
