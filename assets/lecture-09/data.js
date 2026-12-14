"use strict";

(() => {
  const id = "lecture-09";
  const units = [
    ["fundamentals", 1, 13, "資料庫基礎", "資料庫環境、三層架構、綱要與資料獨立性"],
    ["relational", 14, 26, "關聯模型與資料表設計", "屬性、資料列、冗餘、NULL 與無損分解"],
    ["query", 27, 35, "關聯運算與 SQL", "選取列、投影欄、結合關聯與異動指令"],
    ["objects", 36, 38, "物件導向資料庫", "持久物件、物件之間的連結與複合資料"],
    ["integrity", 39, 40, "交易與資料庫完整性", "交易日誌、復原、同時存取與鎖定"],
    ["files", 41, 50, "循序檔案、索引與雜湊", "合併排序檔案、索引定位、儲存桶與碰撞"],
    ["mining", 51, 54, "資料探勘與社會影響", "資料倉儲、探勘方法、隱私與遷移"]
  ].map(([id, start, end, title, description]) => ({ id, start, end, title, description }));

  const glossary = {
    "Database": ["資料庫", "以有組織的方式儲存資料，並透過欄位或連結從不同角度取得相關資訊。"],
    "DBMS": ["資料庫管理系統", "接收程式的要求，負責查詢、更新、權限、交易或其他資料管理工作。"],
    "Internal level": ["內部層", "面對儲存體，處理資料頁、檔案、索引和實際配置。"],
    "Conceptual level": ["概念層", "描述整個資料庫的邏輯結構、關係和約束。"],
    "External level": ["外部層", "提供各使用者或應用程式所需的資料視圖。"],
    "Schema": ["資料庫綱要", "描述資料庫整體的表、欄位、型別、關聯和限制等結構。"],
    "Subschema": ["子綱要", "定義特定使用者或程式要看到的部分結構，通常還需搭配實際權限。"],
    "Data independence": ["資料獨立性", "改變資料庫某一層的組織，讓較上層的程式仍可依原有介面工作。"],
    "Distributed database": ["分散式資料庫", "資料分布在多臺機器上，管理系統可以對使用者呈現統一的邏輯介面。"],
    "Database model": ["資料庫模型", "描述系統如何組織資料及表達資料之間的連結。"],
    "Hierarchical model": ["階層式模型", "用樹表示資料從屬，非根節點的父節點只有一個。"],
    "Network model": ["網狀式模型", "用圖表示資料關係，同一筆資料可經由不同路徑到達。"],
    "Relation": ["關聯", "關聯模型中的一組資料列，常以二維表呈現。"],
    "Attribute": ["屬性", "關聯中的具名欄位，例如課名或學分。"],
    "Tuple": ["資料列（元組）", "由各屬性值組成的一筆資料。"],
    "Degree": ["度數", "關聯包含的屬性數，對應表格的欄數。"],
    "Cardinality": ["基數", "講義此處指關聯包含的資料列數。描述兩個實體的關係時，cardinality 也常指一對多等對應數量。"],
    "Primary key": ["主鍵", "用來唯一識別資料列的欄位或欄位組合。"],
    "Foreign key": ["外鍵", "連到另一張表或同張表中可唯一識別的鍵，可藉約束維持參照完整性。"],
    "Redundancy": ["資料冗餘", "同一項事實存了多份，更新或刪除時可能出現矛盾或失去需要的資訊。"],
    "Decomposition": ["分解", "把大關聯的欄位分到數個關聯，保留能正確連回原資料的欄位。"],
    "Lossless decomposition": ["無損分解", "分解後能藉適當 JOIN 恢復原關聯，既補回原本的列，也不產生額外的列。"],
    "NULL": ["空值", "表示未知、沒有提供或不適用的值。SQL 用 IS NULL 測試空值。"],
    "Selection": ["選取", "依條件挑資料列，通常寫成關聯代數的 σ。"],
    "Projection": ["投影", "保留指定屬性，通常寫成 π。採集合語意的關聯代數會去除重複結果。"],
    "Join": ["結合", "依條件配對不同關聯的資料列，把配對成功的欄位組成結果列。"],
    "SQL": ["結構化查詢語言", "描述如何查詢、異動資料，或定義資料表與約束。"],
    "Object database": ["物件導向資料庫", "以持久物件及物件間的參照保存實體和關係。"],
    "Persistent object": ["持久物件", "結束原本的程式執行後，仍可保存狀態並在之後取得的物件。"],
    "Transaction": ["交易", "作為一個邏輯單位執行的一系列操作，包含全部成立或整組撤銷的要求。"],
    "Transaction log": ["交易日誌", "保存交易及異動紀錄，讓系統故障後有依據完成或撤銷變更。"],
    "Commit": ["提交", "宣告交易完成，系統按其交易與耐久性機制保留已提交的效果。"],
    "Rollback": ["回滾", "撤銷尚未提交的交易所造成的變更。"],
    "Lost update": ["遺失更新", "多個交易以相同的舊值計算，後寫的值覆蓋了前一筆更新的效果。"],
    "Incorrect summary": ["摘要不一致", "統計交易在計算過程中讀到不同時間的部分資料，合計混入不一致的狀態。"],
    "Shared lock": ["共享鎖", "允許符合鎖定規則的多個讀取者共享資料，阻擋不相容的寫入鎖。"],
    "Exclusive lock": ["排他鎖", "用於需要獨占存取的操作，在簡化的鎖定模型中阻擋同一資料的其他讀寫鎖。"],
    "Sequential file": ["循序檔案", "按記錄順序處理，常按鍵欄位排序以支援循序掃描或批次合併。"],
    "EOF": ["檔案結尾", "告知讀取程序沒有下一筆資料，合併時另一檔仍可能有待複製的記錄。"],
    "Index": ["索引", "保存鍵值及相對應記錄位置的輔助結構，可縮小定位資料時要查的範圍。"],
    "Hash function": ["雜湊函數", "依鍵值計算儲存桶編號。不同鍵仍有可能得到相同編號。"],
    "Bucket": ["儲存桶", "依雜湊結果將記錄分組存放的一個區域。"],
    "Collision": ["碰撞", "兩個不同鍵得到同一桶號，必須以適當方式保存並辨認它們。"],
    "Rehash": ["重新雜湊", "容量或雜湊函數改變後，重新計算每筆記錄的位置並遷移資料。"],
    "Data mining": ["資料探勘", "從資料集合中找出有意義的規律、群組、關聯或異常。"],
    "Data warehouse": ["資料倉儲", "整合資料以支援分析。講義聚焦於用較穩定的資料集合進行分析。"],
    "Data cube": ["資料立方體", "依時間、地區等多個維度組織和彙總資料的分析視圖。"],
    "Data migration": ["資料遷移", "把資料搬往另一套結構、環境或系統，通常含轉換與事後驗證。"]
  };

  // Each row follows one physical slide. The source's printed chapter number remains on the image.
  const pages = [
    ["資料庫系統入門","Database;DBMS","本章從「資料怎麼組織」出發，再看如何查詢、維護和分析。站內收在 Chapter 8，原投影片頁面上的章號依原講義保留。","試想選課系統。同一批資料可以回答某學生選了哪些課，也可以反過來列出一門課的學生名單。兩種查法靠學生、課程和修課記錄之間的關係。","Database 存放有組織的資料，DBMS 負責回應應用程式對資料的操作要求。"],
    ["從資料到資訊","Database;Data mining","開場引言把原始資料和解讀後的資訊分開。單一筆交易提供事實，把許多筆資料依時間或對象整理後，才足以回答問題。","一列只記 12 月 14 日借出一本書。連續 30 天依日期統計後，才能看出何時借閱最多。","先交代有哪些原始紀錄，再說透過哪種整理得到需要的資訊。"],
    ["本章路線圖","Database model;Join;Transaction;Index;Data mining","本章依序從資料庫三層架構、關聯模型與物件，到交易、檔案結構以及探勘和隱私。","若先複習表的操作，讀 p.14–35，再用 p.36–40 對照物件與交易。若題目問如何找實體記錄，讀 p.41–50。","關聯模型回答資料如何表示，索引和雜湊回答記錄怎麼找，交易維持一起變更的完整性。"],
    ["資料庫的多種查詢角度","Database;Relation","資料庫的資料項目能藉由內部連結對應。講義的多個角度，指可以沿著不同關係取資訊。","員工表找出員工 E01，沿派任表找到職務 J02，再沿職務表找到會計部。從會計部也可回頭找歷任人員。","A database is an organized collection of interrelated data that can be accessed from multiple perspectives. 這裡的多維度為概念描述，不等同 p.51 的資料立方體。"],
    ["資料庫系統的五個要素","Database;DBMS","資料庫系統同時需要硬體、軟體、人員、操作程序和資料。軟體再分作業系統、DBMS 和應用程式。","圖書館前端接收查書按鈕，DBMS 查詢索引，作業系統管理磁碟。館員與備份流程同樣屬於這個系統。","Hardware, software, people, procedures, and data. 若問軟體，可寫 OS、DBMS、applications。"],
    ["個別檔案與整合式資料庫","Database;Redundancy","上圖各部門各自維護自己的檔案，下圖讓部門和管理端共用整合式資料庫。共用的結構能減少同一事實有多份來源的情況。","地址變更時，個別檔案可能要通知三個部門。若共用員工資料，三個部門在各自權限內可讀到同一份地址。","檔案式各自維護，資料庫式共用整合資料並管理存取。整合後仍須設計權限和備份。"],
    ["資料如何從儲存體到使用者","DBMS;Internal level;Conceptual level;External level","圖由左到右呈現使用者、應用軟體、DBMS、實際資料庫。不同位置所看到的資料表示不同。","使用者輸入課名，應用軟體送出查詢，DBMS 依資料庫模型解讀查詢，再從實際儲存位置取得資料。","使用者看到應用畫面，DBMS 理解邏輯模型，底層維護實體組織。"],
    ["內部層、概念層與外部層","Internal level;Conceptual level;External level","內部層描述硬體與資料如何存放，概念層定義全體邏輯結構，外部層提供特定人員熟悉的呈現。","把 Employee 的索引換成另一種組織屬內部層，在綱要定義 Dept 屬概念層，而館員只能看到姓名及借閱狀態屬外部層。","Internal 說怎麼存，conceptual 說整體有哪些資料及關係，external 說特定使用者看什麼。"],
    ["Schema 與 Subschema","Schema;Subschema;External level","Schema 描述整個資料庫的結構。Subschema 只描述某個使用者或程式所需的部分。","人事綱要可能有姓名、薪資與聯絡欄，公開通訊錄只露出姓名與分機。還要限制角色能查哪些表或視圖。","A schema describes the entire structure. A subschema describes a user-specific portion of it. 實際隱私保護須有權限控制。"],
    ["DBMS、分散式資料庫與資料獨立性","DBMS;Distributed database;Data independence","DBMS 代替應用程式操作資料庫。分散式資料可能存於多臺機器，使用者仍能用統一介面取得資料。","把全年訂單從單機改成依月份分散。若應用仍可用同樣的 Orders 查詢介面，底層變更對程式透明。","資料獨立性是調整資料的組織後，依原介面工作的應用程式可維持原查法。分散式指資料實際放在多臺機器。"],
    ["資料庫模型的分類","Database model;Hierarchical model;Network model;Relation;Object database","講義列出階層、網狀、關聯、物件導向、欄式模型。辨認時看系統描述資料與連結的方法。","樹狀路徑像目錄，網狀可以多路到達，關聯使用欄位和表，物件模型用物件和參照。欄式常用於讀指定欄的大量分析。","分類題先指出表示方式，再舉例。關聯式的 column 欄位和供分析用的欄式儲存是不同層次的描述。"],
    ["階層式模型","Hierarchical model;Database model","資料排列成由根向下展開的樹。一個非根實體只有一個父節點，但可擁有多個子節點。","校、院、系逐層往下適合畫成樹。若同一門課要同時掛在兩個系的課程中，嚴格樹結構須另做參照或複製節點。","In a hierarchical model, a non-root record has one parent and may have many children. 根節點沒有父節點。"],
    ["網狀式模型","Network model;Database model","網狀式模型用圖連接實體。一個實體可以透過不止一條路徑被存取。","一門通識課相連三個系，由任一系的課程清單都能走到同一門課。畫圖時可畫出三條連線指向一個節點。","A network model represents relationships as a graph, allowing several access paths to an entity."],
    ["Relation、Attribute、Tuple","Relation;Attribute;Tuple","Relation 可以畫成表。欄是 attribute，列是 tuple，每一列收集該筆資料在各個欄位的值。","COURSES(No, CourseName, Unit) 有三個屬性。CIS15、Intro to C、5 合成一筆 tuple。","A relation is a table. An attribute is a column and a tuple is a row. 欄標題不是一筆資料列。"],
    ["關聯模型怎麼連表","Relation;Primary key;Foreign key","關聯模型用表描述各種事實，再用可對應的欄位找出跨表關係。RDBMS 是管理這類資料的系統。","學生表的 StudentId 唯一，修課表可以有許多筆相同 StudentId，代表同一位學生修了多門課。","用共同屬性或已定義的外鍵把資料列對起來。要驗證每一筆參照時，可宣告外鍵約束。"],
    ["Degree 與 Cardinality","Attribute;Tuple;Degree;Cardinality","欄數是 degree，資料列數是 cardinality。表格是邏輯表示，實體可以用另一種布局存放。","這頁 COURSES 範例有 No、Course-Name、Unit 三欄，顯示 CIS15、CIS17、CIS19、CIS51 四筆，degree=3、cardinality=4。","Count attributes for degree, and tuples for cardinality. 計算列數時不把欄名算進去。"],
    ["看關係圖的連線","Primary key;Foreign key;Relation","圖是工程師視角的關係示意。辨認連線時，先找表名，再找哪個欄位參照哪個鍵。","一間部門可有多位員工，部門表保留一個 DeptId，員工表可有多列同一 DeptId。先畫一對多，再標出 DeptId。","relation 是一張關聯表，relationship 是表或實體之間的關係。答題可用實際兩個欄位說明。"],
    ["連線關係與日常用語","Relation;Foreign key","這頁用日常照片對照上一頁的資料庫工程圖。「關係」在本章指能從資料結構和條件描述的連線。","學生和課程通常是多對多。用修課表連兩張表，可在每筆修課時另外記成績。","多對多常加一張關聯表。其欄位可同時參照兩端的主鍵。"],
    ["員工關聯的欄與列","Relation;Attribute;Tuple;Primary key","圖用 Empl Id、Name、Address、SSN 表示一個員工關聯。外部顯示哪些欄位可依角色需求決定。","按 Empl Id 定位某員工。姓名可能一樣，員工編號應能分辨這兩筆資料。表在實務上還可設唯一欄位與檢查限制。","先寫關聯名及欄，再指出哪欄適合當唯一鍵。敏感欄位不必提供給所有角色。"],
    ["一張表混進太多事實","Redundancy;Decomposition","員工基本資料、職務定義和派任期間代表三類事實。全塞一張表容易重複，也會增加異動時的風險。","刪除員工的唯一派任行之後，若姓名地址只存於那行，基本資料也會一起消失。地址出現在多行時，漏改其中一行會留下矛盾。","寫出冗餘、更新異常與刪除異常各自從哪一個欄位或資料列產生。"],
    ["分解與無損結合","Decomposition;Lossless decomposition;Join","把大表按欄分開時，保留可連回原始資料的共同欄位。無損指能把原關聯恢復回來。","把員工及派任分開，兩表都保留 EmplId。若每個 EmplId 在員工表對應唯一基本資料，再和該員工的派任配對，就不會把其他人的地址接過來。","無損分解是重新結合等於原關聯。要檢查是否少列，也要檢查是否多出錯誤配對。"],
    ["從派任大表找出重複值","Redundancy;Decomposition;Primary key","圖用同一位員工的多筆派任展現重複。重複當中有些是合法的不同記錄，有些是同一屬性不必要地複寫。","圖中 25X15 因不同職務出現兩列。職務與日期可以不同，姓名與地址屬於員工本身。可將兩類資料拆開。","判斷冗餘要看欄位描述哪一種事實。不同派任列應保留，同一員工的地址只需一個維護點。"],
    ["0 和 NULL 的差別","NULL;SQL","圖用 0 與 NULL 對照。0 是具體的值，NULL 表示目前沒有可用的值。","某課程查得報名人數為 0，表示確知無人報名。若報名資料尚未匯入，存 NULL 可表示未知。查空值用 WHERE count IS NULL。","0 is a known numeric value. NULL represents missing, unknown, or inapplicable data. 使用 IS NULL 判斷。"],
    ["員工資料庫拆成三張表","Decomposition;Primary key;Foreign key","EMPLOYEE 放員工基本資料，JOB 放職務定義，ASSIGNMENT 放員工何時擔任哪個職務。","依圖先圈員工表 Empl Id 和職務表 Job Id。派任表各保留一欄去指它們，日期留在派任。","EMPLOYEE(EmplId, …)、JOB(JobId, …)、ASSIGNMENT(EmplId, JobId, StartDate, TermDate)。派任可重複發生，要依題意選完整的唯一鍵。"],
    ["追 23Y34 的歷任部門","Selection;Join;Projection","先在 ASSIGNMENT 篩 Empl Id 23Y34，再把職務 ID 對到 JOB，最後讀出部門。","圖中這位員工的職務是 S25X 和 S26Z。去 JOB 表對照，分別屬 Personnel 與 Accounting。如果題目限定現在，還要篩在職條件。","Select assignments by EmplId, join on JobId, then project Dept. 題目問歷任時不要加在職條件。"],
    ["以職稱拆表的陷阱","Lossless decomposition;Join;Primary key","圖的提案按 Empl Id、Job Title 和 Job Title、Dept 拆分。若兩個部門可以有同名職稱，光用 Job Title 結合會接出原先不存在的配對。","E01 是人事部助理，E02 是財務部助理。兩張分解表再用「助理」相連，E01 和財務部也會錯誤成對。","用同名職稱作反例，指出共同欄 Job Title 無法區分職務。用唯一 JobId 表達實際對應。"],
    ["選取、投影與結合的角色","Selection;Projection;Join","Select 挑列，Project 挑欄，Join 配對跨表的列。三種關聯運算可組合成多階段查詢。","要找某員工的部門：先挑出該員工的派任列，再對職務表補部門，最後只留下 Dept 欄。","σ 挑列，π 挑欄，JOIN 按條件配對。SQL SELECT 關鍵字所在的欄名清單對應投影，WHERE 對應選取條件。"],
    ["SELECT 圖解：依員工編號挑列","Selection;Tuple;Primary key","投影片以 Empl Id 等於 34Y70 為條件。結果保留符合的那列，但仍有整張表原先的欄位。","把三位員工逐列比對，只圈 34Y70。若題目接著要求姓名才用投影縮欄。","Selection chooses rows that satisfy a predicate. 若鍵值唯一，該等值篩選最多回傳一列。"],
    ["讀懂 WHERE 的兩個條件","SQL;Selection","講義用玩笑查詢示意 WHERE 與 AND。AND 只有兩個判斷都成立，該列才入選。","正式例子是 SELECT * FROM Course WHERE Dept = 'CS' AND Unit = 3。Dept 為 CS 但 Unit 為 2 的資料列不符合。","SELECT * 保留所有欄位。WHERE 用於挑列，AND 要求兩個條件同時為真。"],
    ["PROJECT 圖解：取姓名和地址","Projection;Attribute;SQL","圖把原本四欄的 EMPLOYEE 改成只保留 Name 和 Address 的 MAIL。依標準關聯代數，投影結果採集合語意。","SELECT Name, Address FROM Employee 在 SQL 預設容許相同結果。若要求只留下不同的姓名與地址組合，加上 DISTINCT。","投影保留欄，選取保留符合條件的列。SQL 要重現關聯代數的去重效果時可使用 DISTINCT。"],
    ["等值 JOIN：列出全部匹配","Join;Relation;Tuple","圖用 A.W = B.X。左表 t 的 W=4，而右表 X=4 有兩列，因此 t 在結果會出現兩次。","左表 r 的 W=2 配到 B 的 (2,m,q)。左表 t 配到 (4,d,e)、(4,t,f)。左表 p 的 W=6 沒有配對。內結合合計三列。","每組滿足連接條件的列對都會產生一列；相同鍵有多筆符合時不能只找第一筆。"],
    ["不等值 JOIN：小於也可當條件","Join;Selection","圖改成 A.W < B.X。先列左表的 W，再和 B 表每個 X 比較，不能沿用等值結果。","W=2 可以配 X=4 和 X=5，W=4 只配 X=5，W=6 沒有配對，結果三列。X=2 與左邊 2 相等時沒有通過。","θ-join 可以使用其他比較條件。條件是嚴格小於時，相等不能入選。"],
    ["把派任列接到職務資料","Join;Foreign key;Projection","ASSIGNMENT 用 Job Id 參照 JOB。JOIN 得到員工的派任日期，也有職稱與部門，之後可以按問題再投影。","先挑 JobId = S25X 的派任列，再查 JOB 的 S25X。結果可以讀到 Personnel；只要部門時留下 Dept 欄。","ASSIGNMENT JOIN JOB ON ASSIGNMENT.JobId = JOB.JobId。即使同職稱存在於不同部門，也按 JobId 分清。"],
    ["SQL 對列與表的異動","SQL;Tuple;Relation","INSERT 加一列，UPDATE 改符合條件的列，DELETE 刪符合條件的列。TRUNCATE 通常清空表中資料，DROP 移除表本身。","想留結構下週繼續匯入資料，可考慮在符合引擎約束時用 TRUNCATE。要移除資料表定義才是 DROP TABLE。","INSERT 加資料、UPDATE 改值、DELETE 刪列、TRUNCATE 清表內容、DROP 移除物件。異動前先核對 WHERE 或受影響範圍。"],
    ["SQL 四個例子逐段讀","SQL;Join;NULL;Selection;Projection","第一個例子查在職派任的員工和部門，後面示範新增、刪除、更新。圖上 TermData 與前面 Term Date 欄名有出入，實作應依真實綱要。","用顯式 JOIN 可分開閱讀連接條件與 WHERE。此講義用 '*' 標記尚未結束。若實際用 NULL，查詢改成 IS NULL。更新與刪除宜用可唯一識別的編號。","先找 SELECT 保留的欄、FROM 的資料表、JOIN 所用的鍵與 WHERE 篩列條件。日常實作避免用可能重名的 Name 當唯一異動條件。"],
    ["物件與持久儲存","Object database;Persistent object;DBMS","物件資料庫把實體存成持久物件，物件參照用於表達彼此關係，並由 DBMS 維護。","關掉程式後，員工物件依然可被下一次的程式讀回，員工指向的派任物件也能重新找到。","An object-oriented database represents entities as persistent objects and relationships as links between objects."],
    ["跟著物件間的連結走","Object database;Persistent object;Join","圖中 Employee、Assignment 和 Job 由參照串起來。關聯模型要配對欄位，這個物件圖直接強調物件連線。","從 Employee 開始走到所有 Assignment，每個 Assignment 再走到 Job。要查歷任職務，沿路徑收集每個 Job。","Employee → Assignment → Job。從圖上分清物件、連線與路徑，別把連線當另一筆員工資料。"],
    ["物件導向資料庫的優勢","Object database;Persistent object","物件表示貼近物件導向程式。欄位處理可封裝行為，也可以表達影像、聲音等複合資料。","一個影片物件同時保存畫面資訊、長度與字幕。程式透過定義好的方法取得摘要，可避免每個呼叫者自行拆解內部資訊。","Match the application paradigm, encapsulate behavior, and handle complex data such as multimedia. 資料需求簡單時仍可選關聯式設計。"],
    ["交易、日誌、提交與回滾","Transaction;Transaction log;Commit;Rollback","銀行轉帳的扣款和入帳是一個交易。日誌提供故障復原依據。提交後系統應能保留效果，未完成時可回滾。","甲有 100，乙有 50，轉 20。只有第一步扣到 80 時出錯要把甲恢復成 100，乙留 50。正常提交後甲 80、乙 70。","Transaction 是整組操作。Commit 確認成果，rollback 撤銷尚未提交的異動。交易日誌為復原保留足夠紀錄。"],
    ["並行存取、摘要不一致與鎖","Lost update;Incorrect summary;Shared lock;Exclusive lock","兩個交易同時讀寫同一資料，可能覆寫彼此。彙總也可能讀到不同步的狀態。鎖是協調衝突的一種方法。","庫存原 10，A 和 B 都讀到 10，各自減 1 後先後寫 9，少扣一次。若按順序保護讀改寫，第二筆從 9 開始，最後是 8。","共享鎖通常可和其他共享鎖並存。排他鎖會阻擋同筆資料上的其他共享或排他鎖。題目若問隔離，寫清楚競爭順序。"],
    ["循序檔案、鍵欄位與 EOF","Sequential file;EOF;Index","循序檔案由前往後讀。若記錄按鍵排序，可用掃描方式合併或做批次更新。讀取者必須辨識 EOF。","處理按員工編號排序的兩檔時，只要同時看兩檔目前一筆資料，就能決定下一筆先寫誰。","循序檔案適合順序作業。EOF 表示此檔沒有剩餘記錄，不代表其他輸入檔也讀完。"],
    ["固定長度的員工記錄","Sequential file;Attribute","圖每筆邏輯記錄含 25 字元姓名欄和 6 字元員工編號欄，合共 31 字元。名字不足欄寬用空白填滿。","在單位已明訂為字元、每筆固定 31 個單位時，零起算第 n 筆從 n×31 處開始。若實際用 UTF-8，字元個數不一定等於位元組長度。","先加總欄長，再按題目指定以字元或位元組計算位移。欄位固定才能依相同長度切割。"],
    ["兩份排序檔案的合併演算法","Sequential file;EOF","將兩檔的目前筆互相比鍵值，每次輸出較小者並前進該檔。任一檔到 EOF 後，接著輸出另一檔剩餘項目。","A 檔鍵 [1,4]，B 檔 [2,3,6]。輸出 1、2、3、4 後 A 到 EOF，再附上 6。若兩邊都有相同鍵，如何排序同值可訂明規則。","每筆記錄處理一次，時間 O(n+m)。一端用盡時複製另一端；兩端皆空時輸出空檔。"],
    ["逐格跟著合併圖走","Sequential file;EOF","圖用字母代表整筆記錄的鍵。每步只比兩份檔案還沒輸出的第一筆。","圖中左側輸出由 A、AB、ABC、ABCD、ABCDE 到 ABCDEF。比較出的較小鍵先移出，其他輸入仍保持原順序。","畫出兩個目前讀取位置並圈出較小鍵。某一端空了之後，另一端已排序，依序寫完即可。"],
    ["索引保存鍵和位置","Index;Primary key;Sequential file","索引像導航表，保存要查的鍵值與相對應記錄的位置。可先查索引，再讀資料檔。","查 E025，索引回傳位址 1920，沿著位址讀對應整筆資料。新增資料時還要更新索引，否則定位會和檔案內容不符。","An index maps search keys to record locations. 有索引的查找方式仍取決於索引自己的組織。"],
    ["開啟索引檔案的兩個位置","Index;Sequential file","講義圖中索引在大量儲存體以獨立檔案保存。開啟索引檔案時把索引載到主記憶體。","資料檔可能很多，講義例中只先讀索引。查找鍵值時，透過索引的位址找到大量儲存體上的原始記錄。","先分清索引檔與資料檔。這頁示範整份索引先載入記憶體，其他系統也可分頁載入需要的部分。"],
    ["用雜湊函數定位儲存桶","Hash function;Bucket;Collision","雜湊用鍵值算桶號。資料隨桶分組，查找時先定位到該桶，再確認實際的鍵。","若 h(key)=key mod 10，鍵 31 會在桶 1。鍵 41 也去桶 1，即使找到桶仍要比對完整鍵。","先寫 h(key) 算出的桶號，再於該桶用原始鍵找記錄。雜湊函數不能保證桶號唯一。"],
    ["把 25X3Z 雜湊到 41 桶","Hash function;Bucket","講義把字元轉成 ASCII 的位元串，當成整數後對 41 取餘數。這是本頁的範例函數。","字元串 25X3Z 的 ASCII 十六進位是 32 35 58 33 5A，當成同一整數得 215643337562。除以 41 餘 3，進桶 3。","先照題意將鍵值編碼，再計算 h(k)=k mod 41。餘數在 0 到 40 之間。"],
    ["不同鍵進同一個桶","Hash function;Bucket;Collision","圖用 14、55、96 示範三個鍵對 41 的餘數都是 14。它們可以共用桶，但仍是三筆不同的記錄。","55 = 41×1+14，96 = 41×2+14，14 = 41×0+14。查 55 時去桶 14，再和桶內存放的原始鍵比較。","A collision means different keys map to the same bucket. 桶號一樣時不能把原記錄覆蓋掉。"],
    ["碰撞、負載與重新雜湊","Collision;Rehash;Bucket","講義用 75% 說明負載高時碰撞或查找成本更值得留意。門檻依實作和探查方式而異。擴充儲存桶後可重新雜湊。","若 h(k)=k mod 5，5 與 10 共用桶 0。改成 mod 7 後分到桶 5 與桶 3。所有既有鍵都得用新規則算一次。","Collision 看桶號是否相同。Rehash 對所有記錄套用新容量對應的函數，並搬到新位置。"],
    ["資料探勘、資料倉儲與資料立方體","Data mining;Data warehouse;Data cube","資料探勘從資料集合找規律。資料倉儲整合分析用資料，資料立方體讓使用者依多個維度查看與彙總。","銷售資料可依月份、店別和商品整理。固定月份是切片，往回看整年各地總額是沿維度彙總。","Warehouse 提供分析資料，cube 組織觀察角度，mining 以方法發掘規律。"],
    ["從題意挑資料探勘方法","Data mining;Data cube","講義列出類別描述、類別區辨、群集、關聯、離群與序列模式。先分清有沒有已知類別，以及資料是否有時間順序。","每週常同時買麵包和牛奶是關聯。依消費習慣自動分組是群集。先買電腦、下月買螢幕適合序列模式。","關聯看共現，序列看先後，離群找異常，群集找自然分組；有既定類別時可描述或比較各類的特徵。"],
    ["個資合併與錯誤傳播","Database;Data mining;Subschema","講義指出大量個人資料可能在缺乏有效同意時蒐集。合併資料可推知新增資訊，錯誤也可能因複製而難改。","單獨看匿名化的時間紀錄也許無法辨認個人。再與非常細的地點表合併，可能把同一人的活動串起來。","寫出蒐集、合併、傳播三種風險。若問做法，可舉最小化蒐集、限制用途、分權存取與更正流程。"],
    ["資料庫遷移與收尾","Data migration;Schema;Transaction","最後用圖像帶出 migration。遷移會搬資料或更改資料庫綱要，同時要維持鍵、數量和原有意義。","把一張員工大表拆為三張表時，先備份並寫轉換，驗證列數和外鍵，再做查詢回歸測試。失敗時可依事先準備的方案還原。","遷移流程可寫備份、轉換、驗證、切換與可回復方案；只檢查檔案能開啟還不足以驗證資料正確。"]
  ];

  const concepts = {
    architecture: "資料庫架構", relational: "關聯、鍵與空值", decomposition: "冗餘與無損分解",
    query: "關聯運算與 SQL", object: "物件資料庫", transactions: "交易與鎖定",
    sequential: "循序檔案與索引", hashing: "雜湊與碰撞", mining: "探勘、隱私與遷移"
  };

  const unitOf = page => units.find(unit => unit.start <= page && unit.end >= page).id;
  const slides = pages.map(([title, names, summary, example, exam], index) => ({
    page: index + 1, unit: unitOf(index + 1), title,
    terms: names.split(";"), paragraphs: [summary, example], exam
  }));
  const terms = new Map(Object.entries(glossary).map(([english, [chinese, explanation]]) => [
    english, { english, chinese, explanation }
  ]));
  const activityLinks = {
    8:["db-views"], 9:["db-views"], 21:["db-decompose"], 24:["db-decompose","db-sql"],
    25:["db-sql"], 27:["db-relations"], 28:["db-relations"], 30:["db-relations"], 32:["db-relations"],
    33:["db-sql"], 39:["db-transaction"], 40:["db-locks"], 41:["db-merge"], 43:["db-merge"],
    47:["db-hash"], 48:["db-hash"], 50:["db-hash"], 51:["db-mining"]
  };

  const quiz = [
    [5,"architecture","理解","Which component receives a query from an application and manages access to the stored data?",
      ["DBMS","DBMS 介在應用程式與資料庫之間，接收查詢與異動請求。"],["Schema","綱要描述結構，本身不執行查詢。"],["Data warehouse","資料倉儲是分析用的資料集合。"],["Storage device","儲存裝置保留位元，通常不直接理解應用查詢。"]],
    [8,"architecture","判讀","Which level specifies the overall logical relations and constraints of a database?",
      ["Conceptual level","概念層描述整體資料模型和約束。"],["Internal level","內部層處理實際儲存布局。"],["External level","外部層描述某使用者看到的部分。"],["File-system block level","區塊是實體配置的單位。"]],
    [9,"architecture","判讀","An employee directory exposes names and extensions but omits salaries. What describes this limited view?",
      ["A subschema","子綱要描述特定使用者需要的資料範圍。"],["A transaction log","交易日誌用來復原異動。"],["A primary key","主鍵用於識別資料列。"],["A physical block","磁碟區塊不定義使用者視圖。"]],
    [10,"architecture","推理","A DBMS moves records to several machines without changing the application's query interface. Which property is illustrated?",
      ["Data independence","底層組織變動，原查詢介面可維持。"],["A lost update","此例沒有同時改寫。"],["Projection","投影是挑欄，與資料重分布不同。"],["A shared lock","這不是描述讀取鎖。"]],
    [13,"architecture","判讀","One record can be reached from several parents through different paths. Which of the two early models fits directly?",
      ["Network model","圖允許多條路徑指到同一筆資料。"],["Hierarchical model","講義的嚴格階層模型每個非根只有一個父節點。"],["Sequential file","循序讀取未直接描述這種關係。"],["Hash bucket","桶的設計是為鍵值定位。"]],
    [14,"relational","理解","What is a tuple in a relational table?",
      ["One data row","一列集合了該筆資料的各個屬性值。"],["A column heading","具名欄是屬性。"],["The table name","表名辨認整個關聯。"],["The storage address","位置屬於實體儲存。"]],
    [16,"relational","判讀","A relation has four attributes and six tuples. What are its degree and cardinality?",
      ["Degree 4, cardinality 6","度數看欄，基數看資料列。"],["Degree 6, cardinality 4","把列與欄對調了。"],["Both 24","24 是格數，並非這兩個量。"],["Degree 4, cardinality 7","不能把欄標題也當成資料列。"]],
    [19,"relational","推理","Two employees share the same name. Which value should identify exactly one employee if it is guaranteed unique?",
      ["Employee ID","唯一員工編號可用作鍵。"],["Name","題目已說兩人的名字相同。"],["Department","部門通常包含多位員工。"],["Job title","不同員工可同職稱。"]],
    [20,"decomposition","推理","Deleting a person's last assignment also removes their only stored address from one combined table. What went wrong?",
      ["A deletion anomaly","刪派任時一併失去獨立的員工事實。"],["A hash collision","沒有討論雜湊桶。"],["A successful projection","這是資料異動，不是挑選輸出欄。"],["A shared-lock failure","問題來自表混合不同事實。"]],
    [21,"decomposition","理解","When is a decomposition lossless?",
      ["The appropriate join exactly reconstructs the original relation","重接要還原原本列，不能加多餘列。"],["Only the original column names can be recovered","只恢復欄名無法保證資料正確。"],["The join has at least as many rows as the original","多出錯誤列仍是有問題的分解。"],["The resulting tables have the same names","重點是記錄可還原。"]],
    [23,"relational","判讀","A score is unknown. Which condition finds the row in SQL if the score was stored as NULL?",
      ["Score IS NULL","SQL 用 IS NULL 判斷空值。"],["Score = 0","零是具體分數。"],["Score = NULL","和 NULL 做等值比較不能得到一般的 true。"],["Score > 0","未知的分數無法證明大於零。"]],
    [24,"decomposition","判讀","Where should the start date of a specific job held by an employee be stored?",
      ["ASSIGNMENT","日期屬於特定員工與職務的派任事實。"],["EMPLOYEE","同一員工可能多次派任。"],["JOB","不同員工可在不同日期擔任同一職務。"],["A table of job titles only","職稱不足以指明哪一次派任。"]],
    [26,"decomposition","推理","E01 was an Assistant in HR, and E02 was an Assistant in Finance. If the two projections are joined on Title alone, what happens?",
      ["The join also produces E01–Finance and E02–HR","兩組同職稱都會互相配對，脫離原資料。"],["Only the two original rows appear","Title 在職務關係中不是唯一鍵。"],["No rows are produced","兩邊都有 Assistant，能配對。"],["One employee is silently discarded","兩位員工都各有配對。"]],
    [27,"query","判讀","Which operation retains only selected columns in relational algebra?",
      ["Projection","π 投影挑欄。"],["Selection","σ 選取挑符合條件的列。"],["Join","JOIN 用條件把資料列組在一起。"],["Rollback","Rollback 撤銷異動。"]],
    [28,"query","追蹤","A unique EmployeeId filter matches one row in a four-column relation. What is the result of selection alone?",
      ["One row with four columns","欄數沒有變，只剩符合的列。"],["Four rows with one column","列與欄互換了。"],["One row with one column","再加投影才會縮到一欄。"],["Four rows with four columns","只會留下匹配的資料列。"]],
    [30,"query","推理","Which SQL query returns each department only once, even if many jobs are in it?",
      ["SELECT DISTINCT Dept FROM Job","DISTINCT 將相同輸出值合併。"],["SELECT Dept FROM Job","SQL 預設保留重複結果。"],["SELECT * FROM Job","全欄包含不同職務，無法只得到不重複部門。"],["SELECT Dept FROM Job WHERE Dept IS NOT NULL","排除 NULL 不代表去除重複。"]],
    [31,"query","追蹤","The left keys are [2, 4, 6] and the right keys are [5, 4, 2, 4]. How many pairs does an equality inner join produce?",
      ["3","左鍵 2 配一筆，4 配兩筆，6 無配對。"],["2","兩種匹配鍵各有不同的配對數。"],["4","右表的 5 沒有左表對應。"],["12","12 是所有可能配對，還要套等值條件。"]],
    [32,"query","追蹤","Use the strict predicate A.W < B.X. If W is 4 and the right keys are [1, 4, 2, 5], which right key matches?",
      ["5 only","只有 5 大於左鍵 4。"],["4 and 5","條件是小於，等於 4 被排除。"],["1 and 2","左右方向顛倒了。"],["All four","每一對都須通過條件。"]],
    [33,"query","判讀","To find department names for assignments, which condition normally connects ASSIGNMENT to JOB?",
      ["ASSIGNMENT.JobId = JOB.JobId","派任的職務鍵連到職務定義。"],["ASSIGNMENT.EmplId = JOB.JobId","員工與職務編號表示不同實體。"],["ASSIGNMENT.StartDate = JOB.Dept","日期和部門名稱無關。"],["ASSIGNMENT.JobId = ASSIGNMENT.JobId","這個條件沒有拿右表的鍵配對。"]],
    [34,"query","判讀","Which command removes a table definition as well as its data?",
      ["DROP TABLE","DROP 移除表物件。"],["TRUNCATE TABLE","TRUNCATE 清空列，表定義還在。"],["DELETE FROM","DELETE 移除列。"],["UPDATE","UPDATE 改現有列的值。"]],
    [35,"query","推理","A database marks an active assignment with NULL in TermDate. Which WHERE predicate is appropriate?",
      ["WHERE TermDate IS NULL","實際綱要用 NULL，就應使用 IS NULL。"],["WHERE TermDate = '*'","只有真的用星號字串作標記時才這樣寫。"],["WHERE TermDate = NULL","這不是 SQL 的空值測試。"],["WHERE TermDate IS NOT NULL","這會挑有結束值的派任。"]],
    [36,"object","理解","What makes an object persistent in an object-oriented database?",
      ["Its state survives the program run and can be retrieved later","程式結束後物件仍被保存。"],["Its attributes can never change","持久物件可依允許的操作更新。"],["It has no links","持久物件可以彼此參照。"],["It always stays in RAM","只留 RAM 不保證下次執行還在。"]],
    [37,"object","追蹤","Which path follows the associations from an employee to their job in the slide?",
      ["Employee → Assignment → Job","派任連同員工與職務。"],["Employee → Job → Department first","圖用 Assignment 作為中介。"],["Job → Employee → Assignment only","題目要求從員工出發。"],["Employee → Transaction log → Job","交易日誌不在物件關係圖。"]],
    [39,"transactions","追蹤","A starts at 100 and B at 50. After debiting 20 from A, the transaction fails and rolls back. What are the final balances?",
      ["A=100, B=50","失敗後撤銷未提交扣款。"],["A=80, B=50","保留了半筆交易。"],["A=80, B=70","這是完整轉帳成功後的狀態。"],["A=100, B=70","這會留下單方面的入帳。"]],
    [39,"transactions","理解","What is the principal role of the transaction log in this lesson?",
      ["Support recovery by recording transactions and changes","故障復原要知道哪些變更應保留或撤銷。"],["Make every query sorted","日誌不負責排序結果。"],["Store only a user's view","特定視圖屬於外部層。"],["Replace table keys","日誌與主鍵解決不同問題。"]],
    [40,"transactions","推理","Two transactions both read stock=10, each subtracts one, and each writes 9. What is the final value without protection and the expected correct value?",
      ["Observed 9, expected 8","後一次寫 9 覆蓋前一次效果，少扣一件。"],["Observed 8, expected 9","兩次扣除應得 8，實際只存 9。"],["Both 9","兩筆扣除的總效果應減 2。"],["Both 8","兩筆都寫 9，沒有任一筆寫 8。"]],
    [40,"transactions","判讀","Which locks are normally compatible on the same record in the simplified lock model?",
      ["Two shared locks","兩筆讀取可以共用同一資料。"],["One shared and one exclusive lock","排他鎖會與共享鎖衝突。"],["Two exclusive locks","兩方不能同時取得獨占。"],["All combinations","須依讀寫是否互相干擾判斷。"]],
    [43,"sequential","追蹤","In a merge, input A reaches EOF while input B still has 4 and 9. What happens next?",
      ["Append 4 and 9 in order","另一檔剩餘記錄仍已排序，直接複製。"],["Discard them","EOF 只表示 A 沒有剩餘資料。"],["Start A again","已寫出的資料不能再重複處理。"],["Append 9 before 4","會破壞輸出的排序。"]],
    [43,"sequential","推理","How many record visits asymptotically are needed to merge sorted files with n and m records?",
      ["O(n + m)","兩條讀取指標都只往前，每筆輸出一次。"],["O(n × m)","無須把每一筆和另一檔所有記錄配對。"],["O(1)","輸出筆數隨總記錄數增加。"],["O(log(n + m))","每筆記錄都要被讀取或輸出。"]],
    [45,"sequential","理解","What does the index in the illustrated indexed file store?",
      ["Keys and associated record locations","先用鍵找到位置，再讀真正的記錄。"],["Only the number of columns","欄數不是索引的定位資訊。"],["Every transaction's rollback steps","那屬交易日誌。"],["A separate copy of every selected view","索引通常不是使用者視圖的副本。"]],
    [47,"hashing","追蹤","Use h(k) = k mod 10. What is the bucket for k=31?",
      ["1","31 除以 10 餘 1。"],["3","3 是整數商。"],["10","10 是桶數，餘數小於 10。"],["31","31 是原始鍵。"]],
    [49,"hashing","追蹤","With 41 buckets and h(k)=k mod 41, which pair collides?",
      ["55 and 96","55 與 96 都餘 14。"],["55 and 41","41 的餘數為 0。"],["13 and 55","13 和 14 不同。"],["14 and 41","14 去桶 14，41 去桶 0。"]],
    [50,"hashing","推理","A table changes from five to seven buckets. What must happen to the existing records?",
      ["Recompute each key's bucket under the new mapping","舊桶號可能不再符合新的取餘規則。"],["Leave all keys at their old positions","之後依新函數查找可能找不到。"],["Change only records inserted next week","新舊規則並存會破壞查找前提。"],["Replace all duplicate values with NULL","擴容不應改記錄內容。"]],
    [51,"mining","判讀","Which structure lets an analyst compare sales by year, region and product?",
      ["A data cube","觀察面可按多個維度切分與彙總。"],["A transaction log","日誌的主要用途是復原。"],["A sequential employee file","該檔沒有提供多維分析視圖。"],["An exclusive lock","鎖負責並行協調。"]],
    [52,"mining","判讀","Which method looks for shoppers who tend to buy a monitor after buying a computer?",
      ["Sequential pattern analysis","題目強調前後次序。"],["Association analysis without order","不考慮順序的共現無法表達『之後』。"],["Outlier analysis","題目找常見的先後關係。"],["Class description","題目沒有指定一個已知類別來描述。"]],
    [53,"mining","推理","Why can combining two datasets create a privacy risk even if each looks harmless alone?",
      ["Linking shared details may reveal new facts about individuals","連結共同特徵可能推得任何單一來源都沒直接提供的資訊。"],["Joining tables automatically deletes identifiers","JOIN 只配對資料，是否移除欄由查詢控制。"],["Rows stop being distinguishable after a join","配對後反而可能更容易定位個人。"],["A database cannot preserve old errors","錯誤可隨共用與複製擴散。"]]
  ];
  const orders = [[1,0,3,2], [2,3,0,1], [3,1,2,0], [0,2,1,3]];
  const practice = quiz.map(([page, concept, level, prompt, ...options], index) => ({
    id: "practice-" + (index + 1), unit: unitOf(page), page, level, concept, prompt,
    options: orders[index % orders.length].map(option => ({
      label: options[option][0], explanation: options[option][1], correct: option === 0
    }))
  }));
  StudySite.registerCourse({
    id, label: "Chapter 8", title: "資料庫系統", english: "Database Systems",
    source: "Lecture 10 - Database System",
    lead: "從員工與職務資料表學會 JOIN 和 SQL，再追轉帳、查索引、算雜湊桶。",
    availableNote: "以老師提供的 54 頁課堂投影片為底本。原投影片內標為 Chapter 9，站內依課程順序編為 Chapter 8。",
    examSource: "章內選擇練習與考前診斷依這份投影片編寫。歷屆原題仍按實際收錄內容篩選。",
    questionLanguage: "en", pageAi: false, examMinutes: 35, originalPdf: true, units, slides, terms, concepts,
    practiceActivities: {
      architecture:"db-views", decomposition:"db-decompose", query:"db-relations", transactions:"db-transaction",
      sequential:"db-merge", hashing:"db-hash", mining:"db-mining"
    },
    activityLinks, practice, exam: [], figurePages: new Set(slides.map(slide => slide.page))
  });
  StudySite.registerCourseStudy?.(id, {
    lessons: Object.fromEntries(slides.map(slide => [
      slide.page, { summary: slide.paragraphs[0], sections: [
        { title: "跟著例子推一遍", paragraphs: [slide.paragraphs[1]] },
        { title: "對照投影片的術語", paragraphs: slide.terms.slice(0, 2).map(name => name + " · " + terms.get(name).explanation) }
      ] }
    ]))
  });
})();
