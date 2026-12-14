"use strict";

(() => {
  const { escape: esc } = StudySite;
  const select = (id, label, options) => ({ id, label, options, value: options[0][0] });
  const dataTable = (caption, columns, values) => ({
    caption, columns, rowLabel: "資料列",
    rows: values.map((row, index) => [index + 1, row.map(String)])
  });
  const model = (concept, page, title, starter, fields, run) => ({
    concept, page, title, intro: starter[0], starter, fields, run
  });
  const laboratory = (concept, page, title, starter, controls, setup) => ({
    concept, page, title, intro: starter[0], starter,
    scene: {
      render: () => `<div class="db-lab"><div class="activity-actions">${controls}</div>
        <p class="activity-outcome" data-db-status role="status"></p><div data-db-output></div></div>`,
      bind(element) {
        const root = element.querySelector(".db-lab");
        const output = root.querySelector("[data-db-output]");
        const status = root.querySelector("[data-db-status]");
        const update = (message, labels, values, active = []) => {
          status.textContent = message;
          output.innerHTML = `<dl class="activity-facts">${labels.map((label, index) =>
            `<div><dt>${esc(label)}</dt><dd${active.includes(index) ? ' data-db-active' : ""}>${esc(values[index])}</dd></div>`).join("")}</dl>`;
          for (const cell of output.querySelectorAll("[data-db-active]")) StudyMotion.enter(cell, 3);
        };
        const run = setup(root, update);
        root.addEventListener("click", event => {
          const button = event.target.closest("[data-db-action]");
          if (button) run(button.dataset.dbAction);
        });
      }
    }
  });
  const button = (action, label, primary = false) =>
    `<button class="${primary ? "btn" : "utility"}" type="button" data-db-action="${action}">${label}</button>`;

  const views = model("db-views", 8, "切換資料庫的三層觀察角度",
    ["從館員畫面切到概念層，再看內部層。","比較每次所能看到的資料與結構。","外部層只看自己的視圖，概念層描述全體邏輯，內部層管理儲存。"],
    [select("level", "觀察哪一層？", [["external","外部層"],["schema","概念層"],["storage","內部層"]])], ({ level }) => ({
      external: { headline:"外部層 · 館員看到姓名與可借本數", facts:[["公開欄位","書名、館藏位置、可借本數"],["對應方式","館員視圖"]], explanation:"同一系統也能有管理員視圖。資料庫仍依角色設定權限。" },
      schema: { headline:"概念層 · 資料庫有三種邏輯關聯", facts:[["Book","BookId、Title"],["Copy","CopyId、BookId、Location"],["Loan","CopyId、BorrowerId、DueDate"]], explanation:"綱要描述欄位和它們之間如何對應。" },
      storage: { headline:"內部層 · 由儲存頁與索引定位記錄", facts:[["檔案組織","資料頁與索引"],["例子","CopyId 31 對應資料頁 8 的記錄"]], explanation:"整批移到新磁碟後，館員的查詢介面可以維持原樣。" }
    })[level]);

  const decompositions = model("db-decompose", 26, "把分解的表重接，找出多出來的列",
    ["先用職稱 JOIN，再改用職務編號。","找出原表以外的錯誤員工與部門配對。","同名助理會讓兩筆原始資料錯接成四筆。只有按實際職務編號配對才回到原表。"],
    [select("key", "用哪個欄位結合？", [["title","職稱 JobTitle"],["id","職務編號 JobId"]])], ({ key }) => {
      const assignments = [["E01","J1","助理"],["E02","J2","助理"]];
      const jobs = [["J1","助理","人事"],["J2","助理","會計"]];
      const rows = assignments.flatMap(([employee, id, title]) => jobs
        .filter(job => key === "id" ? job[0] === id : job[1] === title)
        .map(([matched, job, dept]) => [employee, job, dept, matched === id ? "原本有" : "多出的配對"]));
      return {
        headline:`原本 2 列，重新結合得到 ${rows.length} 列`,
        timeline:dataTable("結合結果", ["員工","職稱","部門","和原表比對"], rows),
        explanation:key === "id" ? "J1、J2 在 JOB 中各自只有一筆，員工回到正確的部門。"
          : "人事與會計都有助理，同一職稱的兩筆都被配上。重新結合後多了原表沒有的列。"
      };
    });

  const relationA = [["r",2],["t",4],["p",6]];
  const relationB = [[5,"g","p"],[4,"d","e"],[2,"m","q"],[4,"t","f"]];
  const operations = model("db-relations", 31, "逐一驗證 Select、Project 與 Join",
    ["先跑 W = X，再把條件改成 W < X。","看 W=4 這筆在兩種條件下分別接上幾筆。","等值時它配到右表兩筆 X=4；嚴格小於時只配 X=5。"],
    [select("operation", "要執行哪一種關聯運算？", [
      ["equal","等值 JOIN：A.W = B.X"],["smaller","不等值 JOIN：A.W < B.X"],
      ["selection","選取：A.W ≥ 4"],["project","投影：只取 B.X 並去重"]
    ])], ({ operation }) => {
      const facts = [["A(V,W)", relationA.map(row => "(" + row.join(", ") + ")").join("、")],
        ["B(X,Y,Z)", relationB.map(row => "(" + row.join(", ") + ")").join("、")]];
      if (operation === "selection") return { headline:"選取留下 2 列、2 欄", facts,
        timeline:dataTable("符合條件的 A", ["V","W"], relationA.filter(([, w]) => w >= 4)),
        explanation:"選取只過濾資料列，仍保留 V、W 兩欄。" };
      if (operation === "project") return { headline:"投影只留 X，同值只保留一次", facts,
        timeline:dataTable("投影結果", ["X"], [...new Set(relationB.map(([x]) => x))].map(x => [x])),
        explanation:"右表的 X=4 出現兩次。標準關聯代數採集合語意，所以投影後只出現一次。" };
      const matches = (w, x) => operation === "equal" ? w === x : w < x;
      const rows = relationA.flatMap(([v, w]) => relationB.filter(([x]) => matches(w, x))
        .map(([x, y, z]) => [v, w, x, y, z]));
      return { headline:`符合條件的列對共有 ${rows.length} 組`, facts,
        timeline:dataTable("C 關聯", ["A.V","A.W","B.X","B.Y","B.Z"], rows),
        explanation:operation === "equal" ? "右表可能有多筆相同鍵。每一組符合的配對都要列出來。" : "只選嚴格小於的配對。相等的鍵不會出現在結果。" };
    });

  const sql = model("db-sql", 35, "從派任 SQL 取出在職部門",
    ["在「目前在職」和「全部派任」間切換。","找出哪一個子句使員工 23Y34 歷任的人事部那一列消失。","JOIN 依 JobId 配對。WHERE 再排除有結束日期的派任。"],
    [select("filter", "選擇要查的派任", [["active","目前在職"],["history","全部派任"]])], ({ filter }) => {
      const assignments = [["23Y34","S25X","2006-04-30"],["34Y70","F5",null],["23Y34","S26Z",null]];
      const departments = { S25X:"Personnel", F5:"Sales", S26Z:"Accounting" };
      const active = filter === "active";
      const rows = assignments.filter(([, , end]) => !active || end === null)
        .map(([employee, id]) => [employee, departments[id]]);
      return {
        headline:`查詢輸出 ${rows.length} 列`,
        code:"SELECT a.EmplId, j.Dept\nFROM Assignment AS a\nJOIN Job AS j ON a.JobId = j.JobId" + (active ? "\nWHERE a.TermDate IS NULL;" : ";"),
        timeline:dataTable("查詢結果", ["EmplId","Dept"], rows),
        explanation:"本實驗用 NULL 存未結束的日期。原投影片使用星號。SQL 需要跟著資料表實際的欄名與資料約定。"
      };
    });

  const transfer = laboratory("db-transaction", 39, "轉帳先扣款，再決定提交或回滾",
    ["從甲轉 20 到乙。先扣款，試著回滾；再完成扣款與入帳後提交。","看日誌與兩個餘額如何一起改變。","只扣一半不會留下。成功提交後甲 80、乙 70。"],
    button("debit","扣甲 20",true)+button("credit","給乙 20")+button("commit","提交")+button("rollback","回滾")+button("reset","重設"),
    (root, update) => {
      let stage = "start";
      const transitions = {
        start:["debit"], debit:["credit","rollback"], credit:["commit","rollback"], commit:[], rollback:[]
      };
      const labels = ["甲帳戶","乙帳戶","日誌"];
      const render = () => {
        const balances = stage === "start" || stage === "rollback" ? ["100","50"] : stage === "debit" ? ["80","50"] : ["80","70"];
        const log = { start:"尚未執行",debit:"寫入扣款前後值",credit:"寫入扣款及入帳前後值",commit:"COMMIT",rollback:"ROLLBACK" };
        const description = {
          start:"開始前兩個帳戶合計 150。",
          debit:"只完成扣款，這筆交易還不能提交。可以入帳或回滾。",
          credit:"兩筆異動都已完成。現在可以提交，也可撤銷。",
          commit:"交易已提交。甲 80，乙 70，合計仍是 150。",
          rollback:"交易已回滾，兩個餘額回到開始前的值。"
        };
        update(description[stage], labels, [...balances, log[stage]], stage === "debit" ? [0] : stage === "credit" ? [1] : [2]);
        root.querySelectorAll("[data-db-action]").forEach(control => {
          control.disabled = control.dataset.dbAction !== "reset" && !transitions[stage].includes(control.dataset.dbAction);
        });
      };
      render();
      return action => {
        if (action !== "reset" && !transitions[stage].includes(action)) return;
        stage = action === "reset" ? "start" : action;
        render();
        const available = root.querySelector("[data-db-action]:not(:disabled)");
        if (root.contains(document.activeElement) && document.activeElement.disabled) available?.focus({ preventScroll: true });
      };
    });

  const locks = model("db-locks", 40, "同時減庫存，找出遺失更新",
    ["讓 A、B 各扣一件庫存。先看兩者都讀到舊值，再切換用排他鎖分開整組操作。","比較 B 讀到的數值，核對結果是否扣了兩次。","沒有保護時結果 9，保護完整的讀改寫後結果 8。"],
    [select("mode", "要如何安排兩筆交易？", [["free","可以交錯"],["lock","排他鎖涵蓋讀、改、寫"]])], ({ mode }) => {
      const locked = mode === "lock";
      const rows = locked ? [["A 取得鎖並讀",10],["A 寫回並解除鎖",9],["B 取得鎖並讀",9],["B 寫回並解除鎖",8]]
        : [["A 讀",10],["B 讀",10],["A 寫回",9],["B 寫回",9]];
      return { headline:`最後庫存為 ${rows.at(-1)[1]}`, timeline:dataTable("讀寫過程", ["操作","讀取或寫入的值"], rows),
        explanation:locked ? "B 開始讀之前 A 已寫回 9，因此 B 能正確扣出 8。" : "兩者按同一舊值各算 9。B 最後寫的 9 把 A 的效果蓋掉。" };
    });

  const merge = laboratory("db-merge", 44, "合併兩個已排序的檔案",
    ["每按一次比較，就從兩個檔首拿走較小鍵。","盯著先到 EOF 的 B 檔與 A 檔的剩餘記錄。","輸出 A、B、C、D、E、F，最後兩筆來自仍未結束的 A 檔。"],
    button("next","比較並寫出下一筆",true)+button("reset","重頭操作"),
    (root, update) => {
      const original = [["A","C","E","F"],["B","D"]];
      let files, output;
      const render = (message, active = []) => {
        update(message, ["A 檔剩餘","B 檔剩餘","已寫輸出"], [
          ...files.map(file => file.length ? file.join(" → ") : "EOF"),
          output.join(" → ") || "尚未寫出"
        ], active);
        root.querySelector('[data-db-action="next"]').disabled = !files.some(file => file.length);
      };
      const reset = () => {
        files = original.map(file => [...file]);
        output = [];
        render("先比較 A 檔的 A 和 B 檔的 B。");
      };
      reset();
      return action => {
        if (action === "reset") { reset(); return; }
        const [a, b] = files.map(file => file[0]);
        const chosen = !b || (a && a < b) ? 0 : 1;
        const item = files[chosen].shift();
        output.push(item);
        render(a && b ? `比較 ${a} 與 ${b}，先寫出 ${item}。` : `一份檔案已到 EOF，直接寫出剩下的 ${item}。`, [chosen, 2]);
      };
    });

  const hash = model("db-hash", 49, "算桶號並觀察哪些鍵碰撞",
    ["用 41 桶放入 14、55、96，接著換成 43 桶。","容量改了，要對所有鍵重新取餘數。","41 桶時三筆都去桶 14。改成 43 桶時分別去 14、12、10。"],
    [select("capacity","選擇桶數",[["41","41 桶"],["43","43 桶"],["7","7 桶"]])], ({ capacity }) => {
      const groups = new Map();
      const size = BigInt(capacity);
      const keys = [["14",14n],["55",55n],["96",96n],["25X3Z",0x323558335an]];
      for (const [key, value] of keys) {
        const bucket = Number(value % size);
        if (!groups.has(bucket)) groups.set(bucket, []);
        groups.get(bucket).push(key);
      }
      return { headline:`${keys.length} 筆記錄分在 ${groups.size} 個桶`,
        timeline:dataTable("有資料的儲存桶", ["桶號","桶內的鍵"], [...groups].sort((a,b) => a[0]-b[0])
          .map(([bucket, records]) => [bucket, records.join("、")])),
        explanation:"數字鍵直接取餘數。25X3Z 先將 ASCII 位元視為整數，再取餘數。若同桶有數筆，還要比對原始鍵。" };
    });

  const mining = model("db-mining", 52, "從資料問題選擇探勘方法",
    ["切換共現、先後順序和異常值三個情境。","檢查題意是否要求先後、分組或異常。","共現用關聯分析，有順序用序列模式，找異常用離群值分析。"],
    [select("case","選擇分析問題",[["pair","哪些商品常一起買？"],["order","買電腦後通常再買什麼？"],["outlier","哪幾筆交易金額特別異常？"]])], ({ case: question }) => ({
      pair:{ headline:"關聯分析", facts:[["找的特性","共現"],["資料單位","同一筆購物籃"]], explanation:"麵包與牛奶同筆出現時，只看共同出現，不用比較先拿哪一個。" },
      order:{ headline:"序列模式分析", facts:[["找的特性","先後順序"],["資料單位","同一顧客依時間排序的多筆交易"]], explanation:"先買電腦再買螢幕，與相反順序是不同模式。" },
      outlier:{ headline:"離群值分析", facts:[["找的特性","偏離大多數資料"],["資料例","99、105、110、120、9200"]], explanation:"先圈出差異非常大的 9200，再依背景查證。離群並不自動等於錯誤。" }
    })[question]);

  StudyActivities.register("lecture-09", [views, decompositions, operations, sql, transfer, locks, merge, hash, mining]);
})();
