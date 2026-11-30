"use strict";

(() => {
const units = [
  ["paradigms", 1, 6, "語言的演進與典範", "從程式的表達方式看命令式、函數式、物件導向與宣告式"],
  ["statements", 7, 21, "型別、資料與控制流程", "陣列位移、結構、指派、分支與迴圈"],
  ["functions", 22, 27, "函式、作用域與參數", "追蹤呼叫、回傳、傳值與傳參考"],
  ["implementation", 28, 39, "編譯與直譯", "從原始碼走到目標程式，理解交叉編譯"],
  ["build-runtime", 40, 48, "建置、連結與虛擬機", "前處理、靜態與動態連結、位元組碼與 JIT"],
  ["tokens", 49, 55, "編譯器與詞彙分析", "從字元流辨認 token，交給語法分析器"],
  ["grammar", 56, 70, "語法分析與文法", "CFG、優先順序、語法樹與 dangling else"],
  ["codegen", 71, 83, "語意、最佳化與目標碼", "符號表、型別檢查、IR 與指令生成"],
  ["objects", 84, 90, "物件導向", "實例、建構子、封裝、繼承與多型"],
  ["concurrency", 91, 93, "並行與互斥", "執行緒交錯、遺失更新與臨界區"],
  ["logic", 94, 97, "宣告式與邏輯推論", "解析法、矛盾與 Prolog 查詢"]
].map(([id,start,end,title,description]) => ({id,start,end,title,description}));

const glossary = {
  "Paradigm": ["程式設計典範","組織程式和表達問題的方式。","比較各典範時，說明狀態、指令或規則由誰描述。","命令式用迴圈更新總和，函數式可用 fold。"],
  "Abstraction": ["抽象","透過名稱與介面保留必要的行為，減少讀者需要知道的實作細節。"],
  "Variable": ["變數","程式可透過名稱讀取或更新的資料位置或繫結。"],
  "Data type": ["資料型別","描述可表示的值與允許的操作。","比較加法可用在哪些值上，以及結果的型別。","17 是整數，'7' 是字元。"],
  "Array": ["陣列","一組以索引存取的元素。"],
  "Row-major": ["列優先儲存","在線性儲存中先放完一整列，再放下一列。","元素位移是 row × 欄數 + col。","在 A[2][9] 中 A[1][2] 的元素位移是 11。"],
  "Record": ["紀錄／結構","以名稱存取的多個欄位可具有各自的型別。"],
  "Assignment": ["指派","求出右值，將結果存到左側指定位置。"],
  "Control flow": ["控制流程","決定下一個執行位置的規則。"],
  "Loop": ["迴圈","依條件重複執行一段程式。","確認先檢查條件還是先執行本體。","初值 i=3，while(i<3) 的本體執行零次。"],
  "Function": ["函式","可依名稱呼叫的程式單位，能接收輸入與回傳結果。"],
  "Scope": ["作用域","名稱可以被使用或解析到其宣告的範圍。"],
  "Parameter": ["參數","函式定義中接收呼叫資料的名稱。","區分定義端的形式參數和呼叫端的實際引數。","twice(int n) 的 n 是形式參數，twice(3) 的 3 是引數。"],
  "Return value": ["回傳值","函式算完後傳回呼叫處的值。"],
  "Pass by value": ["傳值","傳入引數的值，函式形參有自己的繫結。","修改傳入的純量形參不改呼叫者變數。","bump(int x) 令 x++，傳入的 n 不變。"],
  "Pass by reference": ["傳參考","形參參考呼叫者傳入的物件。","交代形參與原物件的關係，再追蹤修改後的值。","bump(int& x) 令 x++，n 也加一。"],
  "Compiler": ["編譯器","把來源程式翻成等價的目標形式。","說明來源、目標與翻譯時機。","C++ 可先翻成目的檔，再連結成執行檔。"],
  "Interpreter": ["直譯器","在執行期間實現來源語言或中介指令的語意。"],
  "Cross compilation": ["交叉編譯","編譯器運行的平台與目標程式運行的平台不同。","寫清編譯所在的 host 與產物所需的 target。","在 x86-64 Linux 筆電上產生 ARM Linux 板子的可執行檔。"],
  "Preprocessor": ["前處理器","處理標頭、巨集與條件編譯等指示。"],
  "Assembler": ["組譯器","把組合語言轉成目標機器指令與目的檔資訊。"],
  "Object code": ["目的碼","工具鏈產生的目標形式，可能仍有重定位及外部符號資訊。"],
  "Static linking": ["靜態連結","建置時把所需的函式庫目的碼合入產物。"],
  "Dynamic linking": ["動態連結","載入或執行期間取得相容共享函式庫的符號實作。"],
  "Virtual machine": ["虛擬機","實現指定抽象指令集合的執行環境。"],
  "Bytecode": ["位元組碼","供虛擬機使用的中介指令表示。"],
  "JIT": ["即時編譯","在執行期間把程式的一部分編成較低階的程式碼。"],
  "Lexer": ["詞彙分析器","把字元依詞彙規則分成 token。","說明輸入為字元流，輸出為 token 流。","x3 + 9 包含識別字、加號和整數。"],
  "Token": ["詞彙單位","可以帶有類別、值及來源位置的最小有意義詞彙單位。"],
  "Parser": ["語法分析器","檢查 token 依文法能否形成合法結構，並為後續階段建立語法表示。","解釋文法如何把 token 串接起來。","2 + ; 的符號都認得，卻缺少右運算元。"],
  "Syntax error": ["語法錯誤","輸入的 token 排列不符合語言文法。"],
  "Parse tree": ["剖析樹","依起始符號、產生式、非終結符和終結符展示完整語法推導的樹。"],
  "AST": ["抽象語法樹","保留主要的操作、運算元與控制結構，省略部分純語法細節。","解釋為何省略定界符仍能保留運算分組。","x + y * z 的 AST 以 + 為根，右子樹根為 *。"],
  "CFG": ["上下文無關文法","用起始符號和各非終結符可獨立使用的產生式描述語法。"],
  "Production": ["產生式","描述如何用一串終結符或非終結符替換某個非終結符。"],
  "Terminal": ["終結符","文法中無須再展開的實際輸入符號。"],
  "Precedence": ["優先順序","不同運算子共同出現時，決定運算式的分組。"],
  "Dangling else": ["else 歸屬歧義","巢狀條件的同一個 else 在沒有消歧規則時可能對應不同 if。"],
  "Semantic analysis": ["語意分析","確認名稱、型別、作用域等語法結構以外的規則。"],
  "Symbol table": ["符號表","把宣告名稱對應到型別、作用域或函式簽章等資訊。"],
  "Static semantics": ["靜態語意","可在編譯時檢查的語意規則。"],
  "Runtime": ["執行期","程式運行並處理實際資料的時段。"],
  "Intermediate representation": ["中介表示","供分析、最佳化或產碼使用的程式表示，介於來源和目標之間。"],
  "Optimization": ["最佳化","在保留可觀察語意的前提下，改善程式的成本。"],
  "Code generator": ["程式碼產生器","把分析與中介表示的結果轉成目標平台使用的程式碼。"],
  "Class": ["類別","定義物件的資料結構與操作。"],
  "Object": ["物件","依類別或其他物件模型建立，可有自己的狀態與行為。"],
  "Method": ["方法","物件或類別提供的一項操作。"],
  "Constructor": ["建構子","建立實例時負責初始化的操作。"],
  "Encapsulation": ["封裝","用物件介面控制對內部狀態和實作的存取。"],
  "Inheritance": ["繼承","基於既有類別建構新的類別關係與行為。"],
  "Polymorphism": ["多型","共用呼叫形式可套用到不同類型或接收物件，呈現相應的操作。"],
  "Concurrency": ["並行","數個工作進度可以交錯或重疊。"],
  "Thread": ["執行緒","行程內可獨立排程的執行路徑。"],
  "Mutual exclusion": ["互斥","同一時刻最多一個執行者能進入指定臨界區。"],
  "Race condition": ["競爭條件","結果受控制不足的並行時序影響。"],
  "Clause": ["子句","在解析法的子句形式中，由一組以 OR 連接的文字組成。"],
  "Resolution": ["解析法","消去兩個子句中的互補文字，把其餘文字合併成新子句。"],
  "Unification": ["合一","尋找能讓兩個邏輯式匹配的變數替換。"],
  "Prolog": ["Prolog","用事實和規則表示關係，以查詢尋找證明或變數解的語言。"]
};

const concepts = {
  paradigms: "程式設計典範", types: "型別與聚合資料",
  "array-layout": "列優先陣列定位", "loop-control": "迴圈控制", "pseudocode-cpp": "從虛擬碼寫成 C++",
  "parameter-passing": "傳值與傳參考", "call-stack":"函式呼叫堆疊", "hand-output":"手算程式輸出", "compiler-pipeline": "編譯器工作台", "debug-challenge": "編譯除錯挑戰",
  "build-linking": "跨平台建置與連結", "virtual-machine": "直譯與 JIT",
  "cfg-tree": "運算式的文法推導", "cfg-challenge": "自己畫語法樹", "cfg-exam":"語法樹原題作答", "tree-compare":"剖析樹與 AST 對照", "dangling-else": "巢狀條件的 else",
  "object-state": "物件與封裝", "thread-lock": "執行緒交錯與互斥",
  "resolution-proof": "解析法與矛盾", "prolog-query": "Prolog 規則查詢"
};

const activityLinks = {
  8:["loop-control"],9:["compiler-pipeline"],11:["array-layout"],12:["array-layout"],14:["loop-control"],
  15:["dangling-else"],16:["dangling-else"],17:["loop-control","pseudocode-cpp"],18:["loop-control"],
  22:["call-stack","parameter-passing"],23:["parameter-passing"],24:["call-stack","parameter-passing"],25:["call-stack","hand-output"],26:["call-stack","hand-output","parameter-passing"],27:["call-stack","parameter-passing"],
  29:["compiler-pipeline"],30:["build-linking","virtual-machine"],31:["build-linking"],32:["build-linking"],
  33:["virtual-machine"],34:["virtual-machine"],35:["virtual-machine"],36:["compiler-pipeline"],37:["virtual-machine"],38:["virtual-machine"],
  39:["build-linking"],40:["build-linking"],41:["build-linking"],42:["build-linking"],43:["build-linking"],44:["build-linking"],
  46:["virtual-machine"],48:["virtual-machine"],49:["build-linking"],50:["compiler-pipeline"],51:["compiler-pipeline"],
  52:["compiler-pipeline"],53:["compiler-pipeline"],54:["compiler-pipeline"],55:["compiler-pipeline"],
  56:["cfg-tree"],57:["compiler-pipeline","debug-challenge","cfg-tree"],58:["tree-compare","cfg-tree","compiler-pipeline"],59:["cfg-tree"],60:["cfg-tree","cfg-challenge"],61:["dangling-else"],
  62:["cfg-tree","cfg-challenge","tree-compare"],63:["cfg-tree","cfg-challenge","cfg-exam","tree-compare"],65:["cfg-tree","cfg-challenge","tree-compare","compiler-pipeline"],67:["cfg-tree"],68:["cfg-tree"],69:["cfg-tree"],70:["cfg-tree"],
  71:["compiler-pipeline"],72:["compiler-pipeline"],73:["compiler-pipeline"],74:["compiler-pipeline"],75:["compiler-pipeline","debug-challenge"],
  76:["compiler-pipeline"],77:["compiler-pipeline","debug-challenge"],78:["compiler-pipeline"],79:["compiler-pipeline"],
  80:["compiler-pipeline"],81:["compiler-pipeline"],82:["compiler-pipeline"],83:["compiler-pipeline","object-state"],
  85:["object-state"],86:["object-state"],87:["object-state"],88:["object-state"],89:["object-state"],90:["object-state"],
  91:["thread-lock"],92:["thread-lock"],94:["resolution-proof"],95:["resolution-proof"],96:["resolution-proof"]
};

const notes = `
從原始碼讀到執行結果|Abstraction|上一章處理「解法怎麼走」。這一章用程式語言把解法寫出來，再追蹤它怎麼變成電腦能執行的形式。|以 x = 2 + 3 * 4 為例，人能看懂文字，處理器卻需要對應的指令。後面會把這行拆成詞彙、樹和指令三種表示，確認任何階段都保留先乘後加。|本章主軸是語言如何表達程式，以及系統如何實作與執行它。
程式語言與除錯|Compiler;Runtime|封面的引言用「寫程式就是把錯誤放進去」開玩笑。實際除錯常要先判斷錯誤在哪一個階段出現。|例如漏掉右括號，程式的結構就不完整。索引由使用者輸入、執行時才超過陣列範圍，則必須有執行期檢查或依語言規則處理。|語法錯誤與執行期錯誤可在不同階段發現。碰到題目時先指出錯誤的性質，再說何時能檢查。
本章怎麼讀|Paradigm;Compiler|先讀型別、流程和函式，再追讀翻譯與執行。章末的三節改用物件、工作交錯與邏輯規則來看程式。|練習時每次找一個具體狀態。函式要看呼叫者的變數，語法要看樹的根，並行則要看兩個工作讀到的是哪一版資料。|比較語言時可以分三個面向回答：怎麼寫、怎麼翻譯、執行時遵守哪些規則。
程式語言有多少種|Paradigm|投影片引用歷史語言目錄 HOPL，收錄範圍包含早期與停用的語言。|「有名字並曾被收錄」和「仍有人使用」的統計口徑不同。大小版本或方言算不算獨立語言，也會改變總數。|投影片數字是當時的目錄估計。若考觀念，交代歷史收錄數與現用估計的差別。
不同的程式設計典範|Paradigm;Abstraction|典範是組織程式或表達問題的方式。許多語言支援多種寫法。|用購物車算總額：命令式寫逐筆更新的迴圈，函數式用轉換和歸約，物件導向把資料與行為放進購物車物件，宣告式以查詢描述想取得的結果。|命令式描述步驟，函數式用函式組合，物件導向以物件組織狀態和行為，宣告式描述目標或約束。
組合簡單函式核對餘額|Function;Paradigm|可以把核對餘額分成兩支：先把原餘額與存款加總，再另算提款總額，最後把兩個結果交給求差函式。|原餘額 500，存入 120 與 30，支出 80。分支各自處理得到 650 與 80，合併成 650 − 80 = 570。圖的箭頭表示數值要往哪個函式流。|函數式以函式對輸入做轉換，讓小函式的回傳值組成大運算的輸入。
高階語言的抽象|Abstraction;Variable|抽象讓程式設計師可以用有意義的名稱與結構表達工作，只在必要時深入實作。|從 int n 表示個數，到 if 選路，再到排序函式，抽象層逐級提高。呼叫排序只要知道輸入、輸出和限制，不必每次重寫比較與移動。|抽象保留使用者需要的性質與介面，隱藏較低階細節。可舉變數、控制結構、函式或函式庫為例。
命令式程式的構成|Variable;Assignment|宣告描述會用到的名稱與型別，敘述句則指定讀取、運算、更新及控制流程。|在 int total = 0 中，宣告也帶有初始化。接著做 total = total + price 時，讀取舊值求和，再寫回。兩者在程式中可交錯。|辨認宣告與敘述時，說明前者建立名稱和屬性，後者描述執行動作。宣告可以同時初始化。
整數、浮點數、字元與布林值|Data type|型別規定可表示哪些值和允許哪些操作。符號長得像數字也可能是字元。|整數 7 可直接做算術。字元 '7' 表示文字中的一個符號。浮點數可表示小數但常有近似，布林值在條件中表達真或假。|Data type 定義值集合及合法操作。例子可寫整數的算術、浮點近似、字元編碼和布林邏輯。
讀懂變數宣告|Variable;Data type|看宣告時依序找型別、名稱與初始值。逗號可分隔同一行宣告的多個名稱。|int WeightLimit = 100 明確給起始值。float Length, Width 宣告兩個浮點變數。沒有初值時能不能讀、會讀到什麼，要看語言及儲存期。|從宣告寫出型別、名稱、初值。區分「未顯式初始化」與「初值為零」。
陣列的形狀與儲存順序|Array;Row-major|二維陣列可以用列和欄理解，實體記憶體仍要選定展開方式。|C 的 int Scores[2][9] 有兩列，每列九個。若從 0 起算，Scores[1][2] 在線性列優先順序的 offset 是 1×9+2 = 11。Fortran 的典型陣列儲存為欄優先。|C 採 row-major。對 A[R][C]，A[r][c] 的元素位移是 r×C+c，byte offset 再乘元素大小。
把一維位移還原成二維座標|Array;Row-major|C 的二維陣列一列排完才排下一列。用除法找列，用餘數找欄。|陣列 data[10][20] 的第 87 個零起算位置，87 / 20 取整得列 4，87 % 20 得欄 7。原題把每一格設成線性索引的兩倍，所以該格是 174。|給定零起算 offset k，row = k / COLS 取整、col = k % COLS。依題目的 row-major 模型求值，直接 C 索引可寫 data[row][col]。
用結構把異質欄位綁在一起|Record;Array|陣列通常包含同型別元素，record 或 struct 可把有不同型別的欄位描述成一筆資料。|投影片 Employee 包含 Name、Age、SkillRating。用 Employee.Age 存取年齡；Name 本身仍是字元陣列。結構實體可能為對齊在欄位間保留空隙。|Record 將多個具名欄位組成一個單位，欄位可有不同型別。Array 通常以索引存取同型別元素。
指派先算右側再更新左側|Assignment|同一個指派動作在不同語言可使用 =、:= 或 ←。|若 x 原本是 3，x = x + 1 先讀 3，再算出 4 並寫回。像 C 的 == 才是判斷相等，兩者的工作不同。|Assignment 將右式求得的值存到左側指定位置。比較運算產生真或假。
跳躍與結構化控制流程|Control flow|例子把有標號的跳躍改成 if/else，每條路完成後回到共同的後續位置。|先看條件。低於門檻跳到救援，否則到迴避。讀 goto 版本要跟著標號連線，結構化版本可從分支位置直接看共同出口。|Control statement 決定下一個執行位置。選擇讓同一條件的不同結果執行對應分支。
不同語言的 if 與 else|Control flow|若條件為真執行 A，為假執行 B。三種寫法的差異主要在程式區塊如何標示。|Python 用縮排，C 系語言通常用大括號標一組敘述，Ada 以 THEN、ELSE、END IF 定界。先用區塊找出每一行屬於哪一條路。|If/else 是二路選擇。說條件的真假分別進哪個分支，完成後從共同出口繼續。
while 每一輪先判斷|Loop;Control flow|while 是前測迴圈。第一次條件就為假時，本體執行零次。|令 n=2，執行 while (n > 0) 每輪把 n 減一。判斷順序是真、真、假，最後一次只做條件檢查。do–while 先做本體，起始條件不成立也至少執行一次。|while 先判斷才執行本體，可能零次。do–while 先執行後判斷，至少一次。
switch 如何選分支|Control flow|在投影片的傳統 switch 寫法中，用值找對應的 case。default 處理沒有符合項目的情況。|選到 'B' 時先跑 B。若語言與寫法允許 fall-through，省略 break 會繼續執行後續 case 的敘述。要看目標語言是否允許或要求中斷。|switch 根據值選 case。若沒有匹配且有 default，進入 default。傳統 C switch 的 break 會離開整個 switch。
追蹤 for 的四個位置|Loop;Control flow|for 先初始化，每輪按「判斷、本體、更新」的順序走。|for (int i=0; i<3; ++i) 中，本體看見的 i 是 0、1、2。更新為 3 後條件失敗。本體共三次，條件檢查四次。|for 的初始化執行一次，每輪先判斷，真則執行本體與更新，假則離開。
各語言的註解|Token|註解用來交代意圖、假設或限制，通常在編譯前端被移除或略過。|在 C 系語言中，// 到該行結尾，/* 與 */ 包住一段。若這些字元位於字串常值內，只是字串資料。HTML 使用 <!-- 與 -->，LaTeX 用 % 表示行內註解起點。|註解供閱讀與維護。辨認定界符時要先確認目前位於程式碼還是字串內。
從投影片插圖回頭看程式可讀性||插圖把兩種印出星號圖形的辦法排在一起。左邊用兩層迴圈，右邊把五行輸出直接寫出。|固定五列時，兩種做法都能印出 1 到 5 顆星。若改成由輸入決定列數，迴圈只要更改上限，固定輸出法就要重新安排印出的每一行。|
函式、作用域與參數|Function;Scope;Parameter|函式讓相同的步驟可重複呼叫。閱讀時標出函式標頭、輸入、回傳值和能被看見的名稱。|對 int twice(int x)，x 是形式參數。在 twice(n + 1) 中，n + 1 是實際引數。區域名稱的可見範圍和物件在記憶體的存活時間是兩件事。|Formal parameter 是定義中的名稱，actual argument 是呼叫時提供的資料。區域和全域指的是名稱可見範圍。
呼叫者與被呼叫者的控制權|Function;Parameter|呼叫函式時暫停 caller 的目前工作，執行 callee。回傳後接回原本的呼叫位置。|若 main 執行 y = twice(3) + 1，twice(3) 先產生 6。控制回到 main，完成加一後才把 7 寫進 y。呼叫與回傳還需保存所需執行狀態。|Caller 發出呼叫，callee 執行函式本體。return 把控制權交還 caller，也可傳回結果。
讀懂人口推估函式|Function;Scope|先分出函式用到的輸入、區域暫存與對外結果。函式每呼叫一次，就依這次的資料重新執行。|GrowthRate 是參數，Year 是區域索引，Population 是全域陣列。起初 Population[0] = 100，之後各年用前一年乘上 1 + GrowthRate。若成長率為 0.1，開始三格會是 100、110、121（忽略浮點捨入）。|判斷函式題時先追參數與區域變數，再確認結果是透過 return、輸出或修改外部資料送出去。
傳值讓函式操作自己的副本|Pass by value;Parameter|以傳值呼叫時，形參取得引數的值。對這份形參重新指派不會修改呼叫者的原變數。|例：n=5，呼叫 void bump(int x) { ++x; }。進函式時 x=5，更新後 x=6，返回後 n 仍為 5。若傳的是指標值，指標本身仍複製，但解參考可能改到同一個物件。|Pass by value 使用值的副本。以純量為例，修改形參不改 caller 的變數。
傳參考共用同一個物件|Pass by reference;Parameter|用 C++ 的 int& 傳參考時，形參是原變數的別名。透過它寫入就是寫到呼叫者的物件。|n=5 交給 void bump(int& x) { ++x; }。x 和 n 指向同一個 int，更新完成後 main 讀到 n=6。C 可用複製指標再解參考的寫法達到修改效果。|Pass by reference 讓形參參考原物件，經由形參修改會反映回 caller。用參數宣告和具體值說明。
會回傳結果的函式|Return value;Function|回傳值把計算結果送到呼叫式的位置。圓柱體積可從半徑與高算出。|以半徑 2、高 3 為例，先算底面積 π×2²，再乘 3 得 12π。可把回傳值存進 volume，也可直接交給下一個函式使用。|回傳值經 return 送回 caller，傳出計算結果不需要改輸入變數。
三個翻譯階段要各寫出產物|Lexer;Parser;Code generator|歷屆原題會直接問 Lexical analyzer、Parser 和 Code generator。每個角色寫出輸入、做什麼和產出會比較完整。|以 x = 2 + 3 * 4; 為例，掃描把原字串切成詞彙，剖析把乘法放在加法的子樹，後端依樹與中介表示輸出運算與儲存指令。|Scanner 將字元分成 tokens。Parser 依 grammar 形成 parse tree 或 AST。Code generator 由中介表示產生目標指令。
從一行程式建立翻譯地圖|Token;Parser;Intermediate representation|每一階段把相同的程式換成更適合下一步使用的表示。|把 x = 2 + 3 * 4; 寫成樹時，最上層是指派，右側根是 +，乘法是 + 的右子樹。產生指令時需保留該相依關係。|說明翻譯可依「字元 → token → 語法結構 → 中介表示 → 目標碼」回答，再補上語意檢查。
先翻譯再重複執行|Compiler;Interpreter|純編譯把來源程式先轉成等價的目標程式。產物可反覆執行。|建置流程可能先產生目的檔，再由連結器補上外部函式。之後只要未更動程式或重建條件，同一份可執行檔可吃多組輸入。|Compilation 在執行前將來源程式轉成目標程式。將編譯時間與之後每次執行的時間分開。
在同一個平台編譯與執行|Compiler;Cross compilation|先問編譯器在哪裡跑，再問產物要在哪裡跑。兩者相同即為這頁的本機建置情境。|例如在 x86-64 Linux 上把程式建成 x86-64 Linux 可執行檔。只有指令集相同仍可能不夠，作業系統、檔案格式與 ABI 也會影響能不能執行。|Native compilation 的 host 和 target 相同。回答可列出平台與產物。
交叉編譯的 host 和 target|Cross compilation|交叉編譯是在 X 執行編譯器，產出供 Y 執行的程式。|例如在 x86-64 Linux 筆電上建置 ARM Linux 板子的程式。需要以目標指令集與 ABI 產碼，測試可搬到板子上，或在有合適模擬器時留在本機。|Cross-compiling means compiling on host X to produce code for target Y. 例：x86-64 筆電產生 ARM 板能跑的程式。
直譯時誰控制下一步|Interpreter|純直譯模型中，直譯器在程式執行期間持續存在並掌控執行。|例如直譯器讀運算式，依模型求值，再將結果交給呼叫者。重跑時仍由直譯器執行，某些實作會將分析結果或位元組碼快取起來。|Interpretation 在執行時由 interpreter 驅動程式語意。實際系統可能混合編譯或快取。
來源程式與資料走不同入口|Interpreter|圖中程式提供處理規則，執行資料提供該次操作的值。兩者一起被直譯器用來算出結果。|規則是「把輸入乘二」。用 7 得 14，用 10 得 20。直譯器每次執行同一個運算規則，輸入資料可以替換。|Interpreter executes the program using the input data and produces output. 說明程式決定步驟，輸入決定該次結果。
直譯與編譯的取捨|Interpreter;Compiler|投影片比較的是典型優勢。實際速度、錯誤訊息和除錯能力取決於工具與執行環境。|開啟互動環境後可逐句試驗，常容易縮小問題。提前編譯可能用較多建置時間換更快的多次執行，配合除錯器仍可逐步查看狀態。|常見取捨是編譯偏重提前分析與產碼，直譯偏重執行期控制與互動性。
把可先決定的工作提前|Compiler;Static semantics|編譯器能提前確定部分型別、配置、位址與可用的最佳化。|例如固定長度且大小確定的資料，有機會提前安排儲存位置。編譯器也可把常數 3×4 算成 12。真實效能還受到資料與硬體影響。|把執行前可判定的工作放在 compile time，有機會降低 run time 開銷。舉型別檢查或常數折疊。
互動式直譯與動態程式|Interpreter;Runtime|投影片列出的直譯優勢包含逐次呼叫、觀察變數，以及依執行期需求執行新程式。|互動環境可先定義一個函式，再測試小輸入、檢查中間值。執行期產生的新程式也可動態編譯，具體工程做法由實作選擇。|若部分程式執行時才知道，系統可能需要執行期分析、直譯或動態編譯。
Java 如何混用編譯與直譯|Virtual machine;Bytecode;JIT|Java 原始碼通常先編成 bytecode，再交給目標平台上的 JVM。JVM 可以解讀位元組碼，也可動態將熱點編成本機碼。|把 .class 搬到另一平台時需要相容的 JVM 和依賴。移動的是共同的位元組碼。本機 JIT 產物依平台而異。|Java source → bytecode → JVM。JVM 可用 interpreter 執行，也可用 JIT 產生本機碼。
教材用前段處理說明分工|Preprocessor;Lexer|投影片列出的策略涵蓋巨集展開、切 token 與辨認更高層結構。典型工具鏈會把它們分給不同階段。|以 C/C++ 為例，前處理器處理 #include 和 #define。編譯器的 lexer 識別 token，parser 組出迴圈與函式。空白有時仍是必要分隔符。|回答前處理時可舉引入標頭和巨集展開。辨認完整語法結構通常由 parser 負責。
C 與 C++ 的前處理|Preprocessor|編譯器分析 C 或 C++ 程式前，前處理器處理標頭引入和巨集展開。|投影片定義 #define N 99，後面的 i<N 會展成 i<99。展開發生在語意檢查前，巨集替換本身沒有 C++ 變數的型別或作用域規則。|Preprocessor 處理 #include、#define 與條件編譯，產出展開後的程式供後續分析。
以 C 當作另一個語言的目標|Compiler;Preprocessor|投影片用早期 C++ 工具說明「先翻成 C，再由 C 編譯器產碼」的做法。|第一段保留 C++ 的原意並轉成 C 能表示的結構。第二段照一般 C 工具鏈編譯。一般意義的 source-to-source translation 也可用來轉換其他兩種高階語言。|前段可將一種語言翻成另一種高階語言，再交給第二段工具產生更底層的程式。
靜態連結把所需程式碼納入產物|Static linking;Object code|個別目的檔可保留尚未解決的外部符號。靜態連結時由 linker 解析符號，將需要的物件程式碼從函式庫放入可執行產物。|主程式呼叫公開函式時，只知道名稱和呼叫方式。連結器找到符號的實作，決定位址並修正參照。以後要採用修正版靜態函式庫，通常需重新連結。|Static linking 在建置階段解析外部符號並合入所需的目的碼。更新該函式庫的版本通常需重連結。
組合語言、目的檔、可執行檔|Assembler;Object code;Static linking|編譯器可先輸出組合程式，組譯器轉為可重定位目的檔，連結器負責接合模組與修正參照。|若只看 C++ 與執行檔，發現產生的指令不符預期時很難定位。保留組合語言可直接檢查迴圈、暫存器與呼叫的產碼。|Compiler 產生 assembly，assembler 產生 relocatable object code，linker 連接目的檔與函式庫形成執行檔。
動態連結何時找到函式|Dynamic linking;Object code|動態連結的可執行檔保留共享函式庫依賴。載入器會依平台規則載入函式庫、解析或延後繫結符號。|DLL、.so、.dylib 是不同平台慣例。共享庫若缺少、位元架構錯誤或 ABI 不相容，程式可能無法啟動或呼叫失敗。|Dynamic linking 在載入或執行期間取得共享函式庫中的符號實作，執行環境需具備相容版本。
有些翻譯等到執行時才做|JIT;Bytecode|動態編譯等接近實際執行時才進行，能使用執行期才得知的程式或資料特徵。|Java bytecode 和 .NET CIL 都可作中介形式。執行引擎再依宿主環境選擇產碼方式。之所以延後不是因為型別或翻譯一定只能到這時才知道。|JIT 在執行時產生本機碼。Java bytecode 與 CIL 是可交給各自執行系統的中介表示。
從 Java 來源到虛擬機|Virtual machine;Bytecode|Java 程式先產生 .class 位元組碼，再由 JVM 載入並執行。|把 Java 程式部署到另一平台時，位元組碼可以相同，但兩台平台要有各自相容的 JVM。JVM 執行時可直譯，也可選擇 JIT。|Java 的來源編譯和 JVM 的執行是不同階段。前者產生 bytecode，後者執行或再翻成本機碼。
JIT 在有需要時重新產碼|JIT;Interpreter|JIT 可在程式執行途中接手常被執行的程式路徑，把位元組碼變成宿主機器指令。|例如迴圈第一次進入時先用直譯器。多次跑後，虛擬機若判斷值得，就花時間編譯熱點，後面走本機碼。冷門路徑可能保留直譯。|JIT 將經常執行或需要特殊處理的中介碼於執行時編成本機碼，以編譯成本換取後續執行效益。
編譯和直譯能用在同一套系統|Compiler;Interpreter|「編譯」和「直譯」首先描述系統怎麼處理程式。對同一語言可有不同工具鏈。|編譯還可用於把查詢轉成執行計畫，或把硬體描述轉成實作。要先問來源形式、目標形式以及由誰執行。|分析實作時描述哪一段先翻譯、哪一段在執行時處理。不能只用語言名稱推斷所有實作。
用工具觀察四個建置階段|Preprocessor;Assembler;Object code|從含巨集的程式開始，經前處理、編譯、組譯、連結，產物層次逐步降低。|g++ -E 可看前處理，-S 產生組合語言，-c 產生目的檔。保留個別產物可判斷是缺標頭、無法產碼，還是連結找不到符號。|依序寫 preprocessor → compiler → assembler → linker，各對應展開後原始碼、組合碼、目的檔和執行檔。
編譯器的前端與後端|Lexer;Semantic analysis;Code generator|前端重在理解來源。後端把可用的中介表示轉成指定目標可執行的指令。|前端做掃描、語法、語意。中間可做常數折疊等與機器較無關的改寫，後端再做暫存器配置、指令選擇及目標相關改良。|Front end 分析來源並建立 IR，back end 依 IR 做目標碼產生與目標相關最佳化。
掃描器把字元流變成 token 流|Lexer;Token|詞彙分析找出形式完整的單位，例如名稱 x3 是一個識別字。|讀 x3 = y + 3; 時，掃描器回報識別字 x3、指派、識別字 y、加號、整數 3、分號。它在這一步還不知道 y 是否已宣告。|Lexical analysis 讀字元，辨認 token 類別和內容。常以正規語言或有限自動機描述詞彙規則。
逐格看 Pascal 程式切詞|Lexer;Token|Pascal 範例含關鍵字、名稱、界定符和雙字元運算子。|在 i := i - j 中，:= 整組屬於指派 token。i <> j 的 <> 也是一個運算子。詞彙邊界由規則決定，不能單靠空白分割。|列示 token 時逐一辨認關鍵字、識別字、運算子和分隔符，留意多字元運算子。
詞彙分析簡化後續的輸入|Lexer;Parser|如果 parser 已收到識別字與數值類別，就可以把重心放到文法結構。|price12 的字母和數字由掃描器處理。parser 只要知道目前看見一個 identifier，就能檢查它可否放在指派左側。|Scanner 認 token 形式，Parser 檢查 token 的排列與結構。識別字是否宣告由語意階段處理。
用類別和屬性描述 token|Token;Lexer|token 可同時記錄類別與必要的值，常也保存位置以提供診斷。|const pi = 3.14159; 有五個 token。pi 的類別是 identifier，屬性是名稱 pi。3.14159 的類別是實數常值，值供語意或產碼使用。|token 可用 (kind, attribute) 表示。關鍵字與符號的類別常已足夠，識別字與常值通常需保留字串或數值。
Parser 想看下一個 token 時做什麼|Parser;Lexer;Symbol table|以 nexttoken() 介面運作時，Parser 需要下一格才向 Lexer 取 token。|遇到 if，parser 可接著要求讀左括號與條件。編譯器也可保存找過的識別字，其他階段再填入型別、作用域等屬性。|Lexer 按需提供 token，parser 依文法使用 token。符號表用於保存識別字資訊並支援查找。
巢狀語法為什麼需要結構|Parser;CFG|需要配對的括號或可重疊的區塊，應由文法和可保存巢狀層次的模型處理。|讀 ((x)) 時先壓兩次左括號，看到右括號逐次配對。這種堆疊概念對應 pushdown automaton。|Parsing 可視為辨認 context-free 結構。PDA 用堆疊記錄尚待配對或完成的巢狀層次。
Parser 看 token 能否組成語法樹|Parser;Syntax error|語法分析依語言文法檢查 token 排列並建樹。任何完整的 token 串仍可能無法依指定起始符號推導。|x = 2 + ; 的每個字符都能切成 token，但 + 缺右運算元，所以在語法分析停下。診斷最好指向讀到分號的位置。|Parser 依 CFG 檢查 token stream。可產生 parse tree 或 AST，遇到不符文法的排列就報 syntax error。
具體語法樹保留推導細節|Parse tree;AST|CST 能回看所有 token 怎麼被文法展開。AST 保留對程式結構和意義有用的節點。|讀 x = 2 + 3; 時，CST 可保留分號和各層非終結符。AST 可能只留下 Assignment、x、加法、2、3。省略分號不會省掉運算關係。|CST 保留完整文法推導，AST 省略作為定界或推導中繼的細節，保留操作和其子結構。
CFG 規定哪些結構構得出來|CFG;Parser|CFG 用產生式描述如何從一種語法類別組成另一種。Parser 接到 token 後尋找對應的結構。|最簡例：Expression 可為一個數，或兩個可用的式子由加號連接。若兩種推導造成不同樹，文法可能需要增加優先順序或結合規則。|Context-free grammar 以非終結符、終結符、起始符號與產生式描述語法。
讀懂 BNF 的 ::= 與豎線|CFG;Production|BNF 中 ::= 表示左手邊可展開成右手邊，豎線分隔多種選項。|由 <statement> 選 <assignment>，再展成 <identifier> := <expression>。:= 是實際輸入裡的 token，::= 是寫文法用的符號。|Production 規定一個非終結符如何展開。Terminal 出現在輸入中，nonterminal 表示可展開的語法類別。
沿箭頭讀 if 的語法圖|CFG;Control flow|語法圖把可接受的 token 順序畫成從入口到出口的路。選擇路徑代表可接受的結構變化。|先走過 if、條件、冒號與區塊。若走含 else 的分支，就再搭配冒號與第二段區塊。從時間流程角度讀時，需再根據真假決定執行哪段。|Syntax diagram 要讀可接受的結構與可選路徑。if 的執行順序則是 condition 決定兩個區塊何者執行。
讓 Expression、Term、Factor 分工|CFG;Precedence|把加減、乘除、單一運算元放到不同層級，可用樹表示優先順序。|建立 x + y * z 時，+ 的右子結構是完整 Term，由 y * z 組成。若寫 (x + y) * z，括號把內層加法變成整個左 Factor。|用 Expression 處理加減、Term 處理乘除、Factor 處理識別字或括號。更低層嵌套在更高層內。
用題目給的產生式展開|Production;CFG|這張投影片的規則抄錄有缺漏與不一致，對照 p.62 的圖和歷屆原題時要以該題列出的規則為準。|歷屆題的 Expression → Term 或 Term OP1 Expression，Term → Factor 或 Factor OP2 Term。這套右遞迴規則仍能讓乘除在加減之下，連續同級運算依規則展開。|畫 CFG 樹時，逐個用題目提供的產生式替換非終結符。葉節點從左至右必須拼回原字串。
畫出 x + y * z 的樹|Parse tree;Precedence|根據這張圖，加法的右側是一整個乘法子樹。看懂樹後就能說出每個運算的輸入。|x 先留著，y 和 z 合成乘積，再把兩側交給加法。歷屆題 x * y + x * z 則有左右兩棵乘法子樹。考題要求 parse tree 時要保留規則中的 Expression、Term 等標籤。|根對應整個 Expression。依題目 grammar 把 + 左右展成乘法 Term，葉節點讀回 x * y + x * z。
優先順序與結合方向|Precedence;Parse tree|不同運算子的 precedence 決定誰先形成子運算式。同級運算子的 associativity 決定怎麼分組。|2 + 3 * 4 = 14，因乘法先組在一起。習慣用左結合的 C 減法時，10 − 3 − 2 = (10 − 3) − 2 = 5。題目若提供不同文法，要照題目。|優先順序決定優先分組的運算子。結合律處理同級運算，括號可改寫分組。
巢狀 if 的 else 屬於誰|Dangling else;Parse tree|如果文法沒有消歧規則，同一串 if 與 else 可以得到兩棵不同的樹。|當 B1 假且 else 配內層，整組內層未執行。若 else 配外層，會執行 S2。C 類語言通常讓 else 配最近尚未配對的 if，可用大括號清楚指定。|Dangling else 是同一 token 串對應兩棵語法樹的歧義。常見解法是配給最近的尚未配對 if，或以括號明確分塊。
完整語言有許多終結符與產生式|Terminal;Production|投影片以 C99 文法樣本示意規則規模，並把實際輸入分成關鍵字與符號等類別。|例如 return、if 是關鍵字，&&、!=、-> 是符號。statement 和 expression 是更高一層的語法類別。投影片的統計是特定整理版本。|Terminal 出現在掃描或語法結構的輸入，nonterminal 可依產生式展開。規則數量要指明統計版本。
讀一段 C99 文法索引|Terminal;CFG|完整文法很長。遇到某個 C 表達式時，用對應的非終結符找到規則，再沿其引用往下讀。|本圖是宣告的子文法。讀 static int n; 時，static 屬儲存類別規格，int 屬型別規格。宣告規格可遞迴地接下一個規格，後面才輪到宣告子 n。|完整文法描述語法結構。這張圖可拆出宣告規格，後續還要靠語意規則檢查規格是否可組合。
先讀懂 Pascal GCD 的結構|Parser;Control flow|主要區塊是讀入、while、巢狀 if 和輸出。請留意此頁的 j := j-1 與 p.52 的 j := j-i 不一致。|標準重複相減版會讓較大的數扣掉較小的數。用 8 和 6 追蹤，(8,6) → (2,6) → (2,4) → (2,2)。本頁若照原樣輸入，應分析所見程式與算法規格的差別。|語法正確只代表結構妥當。要證明是 GCD，再檢查每一步是否保留兩數的最大公因數。
把 Pascal GCD 還原成語法樹|Parse tree;AST|定位程式根、宣告、主要區塊。接著沿 while 本體找到條件選擇所屬的位置。|讀樹時從父節點看子節點用途。while 的條件判斷 i 與 j 是否不等，巢狀 if 比較何者較大。只有 body 內的分支會在每輪重新走。|Parse tree 保留文法從根到 token 的推導。AST 保留宣告、條件、指派等結構，可省略不用參與計算的標點。
語法對了還要看程式有沒有意義|Semantic analysis;Static semantics;Runtime|語意分析檢查程式結構中的名稱、型別、呼叫等條件。部分行為須直到執行才有足夠資訊判定。|a[i] 在語法上成立。若 i 由輸入決定，就要看執行時的值才能知道這次是否越界。若寫死 a[999]，有些編譯工具也能提前診斷。|Static semantics 可在編譯期檢查，例如型別。Dynamic behavior 依當次執行狀態而定，例如輸入索引越界。
用符號表查名稱所指對象|Symbol table;Scope;Semantic analysis|符號表保存識別字的宣告資訊，如型別、作用域和函式簽章。語意分析用它查每次使用是否合法。|若 int sum(int a, int b) 已宣告，sum(2) 的括號結構沒有問題，但參數數量不符。內外層同名時，需依作用域規則找這次真的用到哪一個。|Symbol table maps names to attributes such as type, scope and function signature. 可舉未宣告名稱或引數不符。
看同一個名字如何出現在樹和符號表|AST;Symbol table|若語法節點已經查到名稱所指的宣告，可把查找結果附回節點交給後續階段。|例如用 id1、id2、id3 區別 pos、init、rate 的宣告。後端可看 id2 和 id3 的資料位置或型別來選擇指令。|語意分析將識別字解析到宣告，可能產出含型別或符號參照的 AST。
哪些檢查依賴這次輸入|Static semantics;Runtime|可在編譯時完成的檢查，與需要執行時值的檢查要分開。最佳化或靜態分析也可能證明部分執行期條件。|陣列長 8，使用 a[2] 可跟程式一起判定。a[input] 則可能讀到 2 或 12。是否由執行環境拋出例外，取決於語言的越界規則。|Static semantics 在編譯時驗證。需要當次資料的 bounds、overflow 等條件，依該語言與工具決定如何檢查。
合法的形狀也可能有型別錯誤|Semantic analysis;Data type|pos = init + rate * 60 的結構合法。若 pos 的型別無法接受右側整數結果，還是過不了語意檢查。|先從乘法找 rate 和 60 的型別，再檢查加法和指派。有些語言允許轉型或多載，應以題目規則判斷。|Parser 只確認是合法指派結構，Semantic analyzer 查符號表並檢查型別與指派相容性。
編譯時檢查的常見項目|Static semantics;Symbol table|常見靜態檢查包括型別、名稱、呼叫參數與跳躍標籤。看同個 token 在上下文中扮演什麼角色。|若 n 宣告為整數，n(3) 看起來像函式呼叫，但型別不接受呼叫。若 goto 的標籤在可見範圍也不存在，還要回報未找到。|列出 type checking、declaration and scope、argument matching 或標籤合法性，至少搭配一個例子。
常見的執行期檢查|Runtime;Semantic analysis|陣列越界、除以零、無效參照或未初始化值，都可能和執行當時的資料相關。|整數除法 z = 8 / n 遇到 n=0 時會出問題。Java 的整數除零會拋出例外。C 的整數除零屬未定義行為，不能把所有語言視為同一套錯誤處理。|Runtime checks 於執行時驗證操作前提，如何回報或處理失敗取決於語言語意。
為什麼要用中介表示|Intermediate representation;AST|中介表示可讓高階語意、最佳化和平台產碼各自分工。一次編譯可能使用不只一種 IR。|將 x = a + b * 2 改寫為 t1 = b * 2、t2 = a + t1、x = t2，每行讀寫關係更容易追蹤。換目標平台時可共用前段的分析。|IR 是原始碼與目標碼之間的形式，便於分析、改寫及支援多種平台。
AST 也能帶著型別與符號資訊|AST;Intermediate representation|AST 是一種便於後續處理的表示，可在名稱、運算或呼叫節點附上前端分析結果。|對 i := i − j，指派左、右兩次 i 都應解析到同一宣告。若內層另有同名 i，兩處解析結果要看各自所在作用域。|AST 保留程式的核心結構，能註記型別、宣告連結等屬性作為後續編譯輸入。
最佳化要保留程式的可觀察行為|Optimization;Intermediate representation|改寫的目的可能是更快、用較少空間，或降低機器成本。最佳化不必保證得到理論上的最小成本。|對這章小語言，2 + 3 * 4 可折疊成 14。遇到含副作用的呼叫或可能浮點捨入的運算，必須依語言規則確認改寫有效。|Optimization 以不改變合法程式可觀察行為為前提，改善速度、空間等成本。Constant folding 是例子。
機器無關與機器相關最佳化|Optimization;Code generator|有些改寫可針對高階表示做，有些要知道目標架構有哪些暫存器及指令。|例如在 IR 刪除重複讀取，屬於與硬體較無關的分析。最後把 i、j 實際分配到 R1、R2，要看目標暫存器和呼叫規則。|Machine-independent optimization 改寫 IR。Machine-specific optimization 依實際架構做暫存器配置、指令選擇等。
從運算相依關係產生目標指令|Code generator;Object code|目標碼產生把中介運算映射到機器支援的指令與位置。仍要維持原本資料相依。|投影片先在 R2 算 rate × 60，再把 init 放進 R1，相加後寫回 pos 所對應的位置。閱讀指令時每做一步記下暫存值。|Code generation 將 IR 轉為 assembly 或 object code，負責選擇指令及配置必要的暫存資源。
物件可以表示程式的構成|AST;Class|投影片把來源程式、詞彙分析器、語法分析器、程式碼產生器與目的程式畫成可互動的物件。每個元件透過自己的介面交換資料。|例如 Parser 呼叫 Lexer 的 nextToken() 取得下一個 token。Parser 組好語法結構後，Code Generator 可讀取該結構來產生目標指令。|以物件導向概念拆分編譯器，可將掃描、語法分析、產碼封裝為可互動的元件。
類別是規格，物件有自己的狀態|Class;Object|類別定義能保存哪些資料、能做哪些操作。每個物件是依這個定義建立的實例。|建兩個 Counter，初值分別為 0 和 10。對第一個呼叫 increment() 後，第一個變 1，第二個仍為 10，因各自保存自己的計數。|Class is a template for objects. An object is an instance containing state and behavior defined by its class.
從類別圖讀出資料與操作|Class;Object|先分欄看資料成員和方法。投影片用遊戲類別示意，同樣能改用播放器理解。|Player 有 volume 和 playing，提供 play() 與 pause()。兩個實例共享類別寫好的行為，各自保存音量和播放狀態。|回答類別組成時，給一個欄位和一個方法，指出欄位保存狀態，方法描述可發生的動作。
實例變數、方法與物件生命週期|Object;Method;Constructor|欄位保存物件狀態，方法提供行為。建構子在物件建立時初始化，某些語言提供解構子或其他資源清理機制。|Accumulator 的建構子把 sum 設為初值。add(4) 會修改該物件的 sum。C++ 解構子可在生命週期結束時釋放所持有的資源。|Instance variable 保存每個物件的狀態，method 描述行為，constructor 設定初始狀態。
建構子讓新物件一開始就可用|Constructor;Object|建立物件時，建構子可把必要欄位設定好，維持物件的不變條件。|Counter(10) 建立的實例從 10 開始。若要求計數非負，就可在建構時驗證。後續方法可假設已經有合法的起始狀態。|Constructor 在建立實例時初始化欄位，必要時驗證初值，使物件一開始便符合規格。
封裝透過受控介面保護狀態|Encapsulation;Method|把容易破壞物件規則的修改交給方法，把實作細節留在物件內部。|帳戶 balance 設為 private，允許透過 deposit(amount) 合法更新。public、private、protected 依不同語言規定可見範圍。C++ 的 friend 是額外授權。|Encapsulation 封裝資料與操作並限制直接存取，以公開方法維護內部不變條件。
從 private 到 public 看使用方式|Encapsulation;Class|讀類別定義時，先標出外部可見的方法和受限制的欄位。|以 Player 為例，使用者呼叫 setVolume(30)，由方法限制有效範圍。若外部可以直接寫欄位，就可繞過檢查。|private 限制從外部直接存取，public 公開使用介面。欄位初始化、合法性檢查和存取邏輯可留在類別內。
繼承和多型各解決什麼問題|Inheritance;Polymorphism|繼承用已有類別定義另一類別。多型允許同一操作對不同的接收物件有各自行為。|Square 和 Circle 都提供 area()。持有 Shape 介面時呼叫 area()，真正跑哪個版本由物件種類決定。繼承不是共用這個介面的唯一方法。|Inheritance 建立衍生類別。Polymorphism 用共同的呼叫形式，依接收物件的實際類型選擇行為。
並行工作可交錯，也可同時執行|Concurrency;Thread|本頁把 parallel 和 concurrent 並列。現代系統通常用 concurrency 表示多工作可同時推進，parallelism 強調同一時刻真正執行。|單核心用時間分割可從 A 切到 B。多核心可以讓 A 和 B 在同一時刻各自執行。兩種情況都要顧共享資源的使用順序。|Concurrency 是多項工作交錯或重疊推進。Parallelism 是多項工作真正同時執行，通常需要多個執行資源。
工作如何分開再會合|Thread;Concurrency|建立執行緒讓主程式和子工作各自推進。需要結果時可等待子工作完成。|主程式拆成 A、B 兩個輸入段，各自求和，join 完成後加起局部結果。若每加一筆就共同更新總和，需要同步協調。|Spawning creates work that can run concurrently. Join 等待工作完成。執行緒通常共享同一行程的位址空間。
互斥保護完整的更新|Mutual exclusion;Race condition|count++ 可分成讀取、加一、寫回。即使兩個工作各跑一次，如果交錯讀到同一舊值，就可能丟失一次更新。|count=0 時 A 讀 0，B 也讀 0，兩個都寫回 1。若同一把鎖包住完整讀改寫，B 會等 A 寫回後才讀到 1。Monitor 把資料與受控的存取方法結合。|Mutual exclusion ensures only one worker executes a critical section at a time. 必須保護完整的讀、改、寫。
從互補文字推出新子句|Resolution;Unification|解析法以兩個子句中互補的文字作為消去對象，再合併剩下的成分。合一用替換讓各項的結構一致。|從 P ∨ Q 和 R ∨ ¬Q 消去 Q 和 ¬Q，得到 P ∨ R。若把 Q 和 ¬Q 以外的文字也拿掉，就沒有依據。|Resolution 取兩個含互補文字的 clauses，消去該對並合併其餘文字，得到 resolvent。
手算第一步解析|Resolution|先定位互補對 Q、¬Q。剩下的兩個文字仍以 OR 相連。|若 P、R 都為假，第一式單靠 Q 才能成立，第二式單靠 ¬Q 才能成立，兩個條件互相矛盾。所以 P 與 R 至少一個為真。|由 (P ∨ Q) 與 (R ∨ ¬Q) 得 (P ∨ R)，因為若 P、R 都假，將同時需要 Q 和 ¬Q。
推出空子句代表什麼|Resolution;Clause|解析法逐步推導，若消去最後一對後沒有任何文字，就得到空子句。|P ∨ R 和 ¬R 推出 P，再與 ¬P 解析得到空子句。空子句為假，說明原來全部前提不可能同時為真。|解析反駁在推出 empty clause 時證明所給子句集不可滿足。證明須保留每一步的互補文字。
Prolog 的事實、規則與查詢|Prolog;Unification|事實是直接成立的述詞。規則用 head :- body，意思是 body 成立時可以推出 head。|若有 parent(ana, bo) 與 parent(bo, cy)，再定義 grandparent(X, Z) :- parent(X, Y), parent(Y, Z). 查詢 grandparent(ana, Who) 時先讓 Y = bo，再找 Z = cy。|Fact 記錄既知關係，Rule 給出條件，Query 要求證明或找使述詞成立的替換。逗號表示 AND，:- 讀作 if。
`;

const practiceRows = `
5|觀念|paradigms|Which approach expresses a desired relationship or result while leaving the detailed execution strategy to the system?|Declarative programming~宣告式描述目標或關係。|Assembly programming~組合語言指定底層指令。|Imperative programming~命令式描述執行步驟。|Manual memory management~它是管理記憶體的方式。
6|計算|paradigms|A balance starts at 500. Deposits total 150 and withdrawals total 80. What should the composed functions return?|570~500 加 150，再扣 80。|730~提款應扣除。|430~存款應加入。|70~漏掉期初餘額。
9|判讀|types|Which value has character type in C++?| '7'~單引號表示單一字元，C++ 的這個常值型別為 char。|7~它是整數。|7.0~它是浮點常值。|true~它是布林值。
12|計算|array-layout|In row-major A[2][9], what is the zero-based element offset of A[1][2]?|11~1×9+2=11。|4~誤用列數 2 當步幅。|12~11 是零起算位移。|19~索引不用多加一列。
12|計算|array-layout|In data[10][20], where is the element with zero-based linear offset 50?|data[2][10]~50=2×20+10。|data[5][0]~誤把 10 當欄數。|data[10][2]~把列與欄反過來。|data[2][11]~餘數是 10。
13|觀念|types|What can a C struct directly describe?|Named fields of different types~它可將不同型別的具名欄位放在同一筆資料中。|Only one integer~可以有多個欄位。|Only elements of one type~這較像一般陣列。|Only global declarations~struct 並不限定作用域。
14|判讀|loop-control|What is x after executing x = x + 2 twice from x = 3?|7~第一次寫回 5，第二次用 5 算 7。|5~只執行了一次。|3~每次都更新 x。|9~兩次共加 4。
17|追蹤|loop-control|Initially i = 3. How many times does the body of while (i < 3) execute?|0~先判斷，3<3 為假。|1~do–while 才先執行一次。|3~初值不是執行次數。|Infinitely many~條件一開始就為假。
19|追蹤|loop-control|In for (int i=0; i<3; ++i), how many condition checks occur?|4~i 為 0、1、2 時通過，i 為 3 時失敗。|3~只計了三次成功的判斷。|1~每輪更新後都回頭檢查。|6~不需把本體次數加進去。
22|判讀|parameter-passing|In twice(n + 1), what is n + 1?|An actual argument expression~呼叫端提供一個運算式，其值會作為引數。|A formal parameter name~形式參數寫在函式定義。|A return type~運算式出現在呼叫參數位置。|A function declaration~這是呼叫。
25|追蹤|parameter-passing|Let n = 5. After bump(n) where bump takes int x and executes ++x, what is n?|5~x 的值來自 n 的副本。|6~這是函式裡形參的值。|0~呼叫沒有清空原變數。|Undefined~一般 int 傳值不會使 n 失效。
26|追蹤|parameter-passing|Which C++ parameter lets ++x directly update the caller's integer n when called as bump(n)?|int& x~x 參考同一個 int。|int x~形參是副本。|const int& x~不能透過它執行 ++x。|const int x~既是副本也不能修改。
28|觀念|compiler-pipeline|What does a parser receive and produce in a common compiler design?|Tokens in, a syntax representation out~語法分析從 token 流建立樹或同等結構。|Raw characters in, tokens out~這是 scanner 的工作。|Assembly in, object files out~這是 assembler 的工作。|Object files in, executable out~這是 linker 的工作。
32|情境|build-linking|Which example is cross-compilation?|An x86-64 Linux host builds an executable targeting ARM Linux.~執行編譯器與執行產物的平台不同。|Rebuilding an x86-64 app on the same host.~host 和 target 相同。|Running an app twice on ARM.~這沒有描述編譯。|Sending source code to a server.~只傳檔不能確定 host 和 target。
33|觀念|virtual-machine|What remains active during execution in the pure interpretation model?|The interpreter~它掌控執行過程。|The assembler~組譯器會先產生目的碼。|The source-code editor~執行不由編輯器負責。|A static linker~它在產出執行檔時工作。
38|情境|virtual-machine|What does a conventional Java compiler produce from .java source?|Bytecode for a compatible JVM~.class 位元組碼交給 JVM。|Only x86-64 instructions~它通常不直接產生宿主機器碼。|C++ header files~Java 的這段流程無須 C++ 標頭。|A syntax error for every file~合法來源可以成功編譯。
40|判讀|build-linking|At which step is a C macro such as N expanded?|Preprocessing~展開後的內容才送去語法與語意分析。|Static linking~連結器處理目的檔。|Execution~巨集在建置階段就已展開。|Register allocation~這是較後面的程式碼產生工作。
42|觀念|build-linking|What happens to required static-library code at link time?|It is included in the link output.~連結器合入需要的目的碼。|It is always downloaded at run time.~靜態函式庫通常在建置時就提供。|It remains a comment in the source.~程式碼會參與可執行結果。|The parser resolves every machine address.~解析位址通常是連結相關工作。
44|情境|build-linking|An executable depends on a shared library missing from its destination. Where can the problem appear?|At loading or when the library is required.~動態連結仍需執行環境提供相容的函式庫。|Only when the lexer runs.~詞彙分析不讀執行期共享庫。|In every unrelated program.~只影響使用該依賴的程式。|Only in the editor.~載入器可能直接回報錯誤。
47|觀念|virtual-machine|What does a JIT compiler typically do with frequently executed bytecode?|Compile it to native code during execution.~可花一次編譯成本換後續使用的速度。|Translate all source before any run in every case.~這是提前編譯的描述。|Change the expression's intended result.~最佳化仍須保留語意。|Replace all bytecode with comments.~註解無法執行。
49|判讀|build-linking|What does g++ -S normally produce from a valid C++ source file?|Assembly text~停止於組譯前，輸出組合語言。|An executable~它沒有執行後續連結。|Only macro-expanded source~g++ -E 才停在前處理。|An already linked shared library~沒有進入連結。
52|判讀|compiler-pipeline|How many tokens are in x3 = y + 3; ?|6~x3、=、y、+、3、;。|7~x3 是單一識別字。|5~分號也是 token。|10~空白和字元數不是 token 數。
54|判讀|compiler-pipeline|Which token pair describes pi in const pi = 3.14159; ?|(identifier, pi)~pi 是名稱，名稱本身是屬性。|(keyword, pi)~這裡的關鍵字是 const。|(realnumber, pi)~實數常值是 3.14159。|(operator, pi)~pi 不是運算子。
57|診斷|compiler-pipeline|Which stage first rejects x = 2 + ; in the lab language?|Parsing~掃描成功，但 + 缺右運算元。|Lexical analysis~每個符號都有合法 token。|Runtime~語法階段就會擋下。|Linking~問題不涉及連結。
58|比較|cfg-tree|What is typically retained in a concrete syntax tree but omitted from an AST for x = 1; ?|The terminating semicolon~分號是定界細節，AST 以指派節點保留意思。|The target x~指派目標不能省。|The assigned value 1~仍須知道存入的值。|The assignment operation~AST 要保留操作。
60|判讀|cfg-tree|In the rule Expression ::= Term, what is Expression?|A nonterminal~它是可用產生式展開的類別。|A literal token from the input~它不是被解析式子的來源字元。|The file's output~文法規則不描述輸出。|A machine instruction~這是語法類別。
64|推理|cfg-tree|Under ordinary arithmetic precedence, what is the root operator of x * y + x * z?|+~兩棵乘法子樹作為加法的兩個運算元。|The left *~乘法在加法子樹裡。|The right *~右乘法也在加法子樹裡。|x~x 是葉節點。
65|計算|cfg-tree|With left-associative subtraction, what is the value of 10 − 3 − 2?|5~先算 10−3，再減 2。|9~這相當於右結合。|11~沒有按左結合分組。|−5~分組並不改變減法兩側的順序。
66|推理|dangling-else|With the closest-unmatched-if rule, which if receives else in if B1 then if B2 then S1 else S2?|The inner if B2.~它是距離 else 最近且尚未配對的 if。|The outer if B1.~顯式分塊才能讓這個例子的 else 配給外層。|Both ifs.~一個 else 屬於一個 if。|Neither if.~給定規則能找到配對。
72|診斷|compiler-pipeline|A call has valid syntax but supplies only one argument to a function requiring two. Which stage can use the signature to diagnose it?|Semantic analysis~由符號表取得函式簽章並確認引數數量。|Tokenization~掃描只識別詞彙。|Assembly~問題在產碼前就能定位。|Execution only~簽章已知時可在編譯期檢查。
75|診斷|compiler-pipeline|In the lab language, what first rejects x = missing + 3; if missing has no declaration?|Semantic analysis~語法成立，名稱查找失敗。|Lexical analysis~missing 是合法識別字。|Parsing~運算元位置容許識別字。|Optimization~前段已經擋下。
77|診斷|compiler-pipeline|A valid integer expression divides by a number read at runtime. When can a checked execution report that this value is zero?|When the division is executed.~實際分母由當次輸入決定。|When token boundaries are recognized.~掃描器不知道該值。|Only after program exit.~遇到操作時就能檢查。|Before input is provided in every case.~執行資料還未得知。
78|觀念|compiler-pipeline|Why introduce an intermediate representation?|To separate source analysis, optimization, and target generation.~各階段可針對適合的形式處理。|To guarantee no code generation is needed.~最後仍須執行或生成目標表示。|To remember only whitespace.~IR 保存與運算有關的資訊。|To force a single processor architecture.~共用前段反而利於支援不同目標。
80|計算|compiler-pipeline|Which expression can replace 2 + 3 * 4 by constant folding in the lab's integer model?|14~先求乘法 12，再加 2。|20~把加號錯誤分在乘法子樹。|24~無法由原算式得出。|9~把乘法當作加法。
82|追蹤|compiler-pipeline|A stack machine executes PUSH 2, PUSH 3, MUL. What remains on the stack?|6~MUL 取出 2 和 3，再把乘積推回。|2, 3, 6~兩個運算元已被取出。|5~這是 ADD 的結果。|Nothing~運算結束會放回結果。
84|追蹤|object-state|Counters A and B start at 0 and 10. Only A.increment() runs. What are their counts?|1 and 10~兩個實例各自保存欄位。|1 and 11~方法只在 A 上執行。|0 and 11~呼叫的接收者是 A。|1 and 1~B 的初值與 A 無關。
88|觀念|object-state|Which design lets a class prevent negative deposits from changing its balance?|Keep balance private and validate in a public deposit method.~狀態透過受控介面更新。|Let callers directly write any balance.~可繞過驗證。|Remove all checks from deposit.~有機會寫入非法狀態。|Share one balance across every instance.~共享欄位無法解決合法性。
90|情境|object-state|Shape references a Circle, and area() is dynamically dispatched. Which implementation is used?|Circle's area implementation~依實際接收物件選方法。|Whichever method is shortest.~執行期派送不依長度。|Always the abstract declaration.~抽象宣告只規定介面。|Every available area method.~一次呼叫只派送到對應實作。
91|比較|thread-lock|Can two tasks make concurrent progress on a single-core CPU?|Yes, their steps can interleave by time sharing.~工作的進度可交錯推進。|No, each task requires its own core.~交錯可在單核心發生。|Yes, both always execute on the core at exactly the same instant.~此題的單核心模型一次跑一項。|Only if the tasks access the same variable.~是否共享資料不是並行的條件。
93|追蹤|thread-lock|A and B each read count = 0, then separately write their incremented value. What is the final count?|1~兩個都從 0 算成 1，後寫者覆蓋同一值。|2~兩次讀取沒有看到對方的更新。|0~發生了兩次寫回。|3~最多只有兩次加一的工作。
94|推理|resolution-proof|Which clause resolves P ∨ Q with R ∨ ¬Q on Q?|P ∨ R~消去 Q 與 ¬Q，再保留 P 與 R。|Q ∨ ¬Q~恰好是要消去的一對。|P ∧ R~解析所得子句以 OR 相連。|P~沒有規則支持直接丟棄 R。
96|推理|resolution-proof|What does the empty clause derived by resolution show?|The original clause set is unsatisfiable.~推出恆假的空子句，代表前提不可能同時為真。|All variables must be true.~證明的是沒有滿足全部子句的賦值。|Every clause is a tautology.~空子句恆假。|The starting clauses had no literals.~空子句可由含文字的前提推得。
97|追蹤|prolog-query|Given parent(ana, bo), parent(bo, cy), and grandparent(X,Z) :- parent(X,Y), parent(Y,Z), what satisfies grandparent(ana,Z)?|Z = cy~先找 Y=bo，再用 parent(bo,cy) 得 Z=cy。|Z = bo~bo 是中間變數 Y。|Z = ana~查詢的第一個引數固定為 ana。|No result.~兩個子目標都可由事實滿足。
`;

const rows = notes.trim().split("\n").map(row => row.split("|"));
const slides = rows.map(([title,words,summary,example,exam], index) => ({
  page:index+1, title, terms:words ? words.split(";") : [], paragraphs:[summary,example], exam
}));
const terms = new Map(Object.entries(glossary).map(([english,[chinese,explanation]]) => [english,{english,chinese,explanation}]));
const orders = [[2,0,3,1],[0,3,1,2],[1,3,0,2],[2,1,3,0]];
const practice = practiceRows.trim().split("\n").map((row,index) => {
  const [pageText,level,concept,prompt,...answers] = row.split("|");
  const page = Number(pageText);
  const options = answers.map((answer,position) => {
    const [label,explanation] = answer.split("~");
    return {label:label.trim(),explanation,correct:position===0};
  });
  return {id:"practice-"+(index+1),unit:units.find(unit=>page>=unit.start && page<=unit.end).id,
    page,level,concept,prompt,options:orders[index%orders.length].map(i=>options[i])};
});

StudySite.registerCourse({
  id:"lecture-07",label:"Chapter 6",title:"程式語言",english:"Programming Languages",
  lead:"從一行原始碼追到語法樹與執行結果，再動手理解參數、物件與執行緒如何改變程式狀態。",
  availableNote:"頁碼依老師原始 PDF 的實際順序。詳解另外標出講義範例與題目規則有差異的地方。",
  examSource:"考古題保留原題與配分，可依本章或已讀頁面出題。選擇練習可按範圍抽題，接著練尚未答對的題目。",
  questionLanguage:"en",examMinutes:40,originalPdf:true,units,slides,terms,concepts,activityLinks,
  practice,exam:[],figurePages:new Set(slides.map(slide=>slide.page))
});
// Offline tools load the course without registering browser-only views.
StudySite.registerCourseStudy?.("lecture-07", {terms:Object.fromEntries(Object.entries(glossary)
  .map(([name,[,description,exam,example]]) => [name,{explanation:description,exam,example}]))});

const explain = (title, ...paragraphs) => ({title,paragraphs});
const walk = (title, ...steps) => ({title,steps});
const codeSample = (title, snippet) => ({title,snippet});
const compare = (title, headings, rows) => ({title,table:{caption:title,headings,rows}});
const links = (title, ...pages) => ({title,pages});
const expanded = {
  5: [
    compare("同一個購物車，四種寫法", ["典範","怎麼表達"], [
      ["命令式","total 從 0 開始，逐筆加到 total。"],["函數式","將品項映射成金額，再用歸約組合。"],
      ["物件導向","對購物車呼叫 total()，內部品項由物件管理。"],["宣告式","用查詢描述要對哪些資料取總和。"]
    ]),
    links("接著讀", [84,"類別與物件"],[94,"宣告式規則"])
  ],
  7: [
    explain("歷屆題怎麼區分 HTML 和程式語言",
      "HTML 提供文件元素與結構，例如 h1 表示一級標題。HTML 本身通常分類為標記語言。網頁若要依條件更新資料或控制流程，可以搭配 JavaScript。",
      "可以用「瀏覽器如何理解」來作答：HTML 交代頁面裡有什麼與它的語意，JavaScript 交代執行時做哪些動作。瀏覽器讀到 <script> 時，執行的是其中的 JavaScript。")
  ],
  12: [
    compare("用兩道原題對照", ["線性位移","列、欄","該格內容"], [
      ["87","87 / 20 = 4，87 % 20 = 7","data[4][7] = 87 × 2 = 174"],
      ["50","50 / 20 = 2，50 % 20 = 10","data[2][10] = 50 × 2 = 100"]
    ]),
    explain("讀題時先圈起欄數",
      "每列有 20 個元素，因此跨一列要跳 20 格。以資料內的位移計算時，先從索引 0 起算。",
      "題目用平坦指標提示儲存順序。自己寫可攜的 C 程式時，可用 data[k / 20][k % 20] 表達原本的二維存取。")
  ],
  17: [
    compare("用第一次條件就為假的例子比較", ["初始 i = 3，條件 i < 3","執行順序","本體次數"], [
      ["while","先檢查，立即離開","0 次"],
      ["do–while","先跑本體，再檢查","1 次，例如本體只是輸出 i"]
    ])
  ],
  19: [
    codeSample("追蹤從 0 到 2", "int sum = 0;\nfor (int i = 0; i < 3; ++i) {\n    sum += i;\n}"),
    walk("把程式拆成四種動作","初始化 i = 0。","檢查 i < 3，成功才累加。","更新 ++i，回到條件。","當 i = 3 時跳出，sum 為 3。")
  ],
  25: [
    codeSample("C++ 傳值例子", "void bump(int x) {\n    ++x;\n}\n\nint n = 5;\nbump(n);"),
    links("擺在一起比較", [26,"相同呼叫改成 int&"])
  ],
  26: [
    codeSample("C++ 傳參考例子", "void bump(int& x) {\n    ++x;\n}\n\nint n = 5;\nbump(n);"),
    explain("遇到指標也要分清是哪一份被修改",
      "在 C 的 void bump(int *p) 中，p 的指標值來自副本。透過 *p 寫入會改指定物件，對 p 本身重新指定則不會改 caller 保存的指標。")
  ],
  28: [
    compare("先寫出每個階段的輸入與產物", ["階段","拿到什麼","交出什麼"], [
      ["Lexer","原始碼字元","識別字、整數、運算子等 token"],
      ["Parser","token 串流","符合文法的剖析樹或抽象語法樹"],
      ["Code generator","已檢查的中介表示","組合語言或其他目標碼"]
    ]),
    links("往下追同一條翻譯路徑", [50,"前端和後端"],[72,"符號表"],[82,"目標碼"])
  ],
  32: [
    compare("把 host 和 target 寫在紙上", ["情境","Host","Target"], [
      ["本機編譯","x86-64 Linux","x86-64 Linux"],
      ["交叉編譯","x86-64 Linux","ARM Linux"]
    ]),
    explain("執行條件比 CPU 名稱多",
      "還要配對 ABI、作業系統、可執行檔格式與程式依賴。將 ARM 檔案複製給相容的 ARM 裝置執行，是部署步驟。")
  ],
  49: [
    codeSample("依序保留四種產物", "g++ -E main.cpp -o main.ii\ng++ -S main.ii -o main.s\ng++ -c main.s -o main.o\ng++ main.o -o program"),
    explain("如何解讀 g++ -v","-v 會列出工具鏈呼叫與版本資訊。若要觀察單一中間產物，可配合其餘選項指定停在哪一步。")
  ],
  52: [
    compare("先看由多字元組成的 token", ["原文","類別","別切成"], [
      [":=","指派","冒號、等號"],["<>","不等於","小於、大於"],["writeln","識別字","分開的字母"]
    ])
  ],
  57: [
    compare("從報錯位置回推階段", ["例子","第一個擋下的階段","原因"], [
      ["x = 2 @ 3;","詞彙分析","這個小語言沒有 @ 這個 token。"],
      ["x = 2 + ;","語法分析","+ 後面需要右運算元。"],
      ["x = missing + 3;","語意分析","missing 符合名稱規則，但在符號表找不到。"],
      ["x = 8 / d;，執行時 d=0","執行期","運算拿到零分母。"]
    ])
  ],
  58: [compare("從具體語法樹縮成抽象語法樹", ["項目","CST","AST"], [
    ["分號","葉節點保留分號","指派節點已表達結束邊界"],
    ["優先順序","由完整 Expression、Term、Factor 路徑顯示","由 + 和 * 的父子關係顯示"]
  ])],
  60: [codeSample("簡化的 BNF 範例", "<statement> ::= <assignment>\n<assignment> ::= <identifier> := <expression>")],
  64: [
    codeSample("2025 年原題的完整分組骨架", "Expression\n├─ Term → Factor(x) OP2(*) Term → Factor(y)\n├─ OP1 → +\n└─ Expression\n   └─ Term → Factor(x) OP2(*) Term → Factor(z)"),
    walk("如何自己檢查一棵樹","在 Expression 層使用 OP1 展開 +。","左右各用 Term 層的 OP2 展開乘法。","依序讀終結符，應得到 x * y + x * z。")
  ],
  66: [
    compare("把同一組條件帶進兩種配法", ["B1","B2","else 配內層","else 配外層"], [
      ["真","真","S1","S1"],["真","假","S2","兩者都不執行"],["假","不需測試","兩者都不執行","S2"]
    ])
  ],
  72: [
    compare("在符號表找到宣告", ["名稱","資訊","使用時核對"], [
      ["pos","int，區域變數","右式須可指派給 int"],
      ["sum","(int, int) → int","呼叫傳入兩個相容引數"],
      ["rate","int，外部或本地宣告","作用域必須涵蓋使用位置"]
    ])
  ],
  78: [codeSample("三位址中介表示", "t1 = b * 2\nt2 = a + t1\nx = t2")],
  82: [
    compare("逐條讀取投影片的暫存器", ["指令","結果"], [
      ["MOVF id3, R2","R2 讀入 rate。"],["MULF #60.0, R2","R2 變為 rate × 60。"],
      ["MOVF id2, R1","R1 讀入 init。"],["ADDF R2, R1","R1 變為 init + rate × 60。"],["MOVF R1, id1","將 R1 寫給 pos。"]
    ])
  ],
  88: [
    codeSample("用介面保護欄位", "class Counter {\nprivate:\n    int count;\npublic:\n    explicit Counter(int start): count(start) {}\n    void increment() { ++count; }\n    int value() const { return count; }\n};"),
    explain("為什麼 value() 回傳數值副本","讀取計數的呼叫者拿到結果，不能透過回傳值直接修改 count。更新規則集中在 increment()。")
  ],
  93: [
    compare("兩次都加一，為何最後只得到 1", ["步驟","執行緒 A","執行緒 B","共享 count"], [
      ["1","讀到 0","尚未讀","0"],["2","保留快照 0","讀到 0","0"],
      ["3","寫回 1","保留快照 0","1"],["4","完成","寫回 1","1"]
    ]),
    explain("這是教學用的交錯模型","真實 C++ 中，若不同執行緒對同一個非原子變數有未同步讀寫，程式有 data race，結果不能保證符合這一張表。")
  ],
  96: [
    walk("手算三步解析","P ∨ Q 和 R ∨ ¬Q 消去 Q，得 P ∨ R。","P ∨ R 和 ¬R 消去 R，得 P。","P 和 ¬P 消去 P，沒有剩下文字，得到空子句。")
  ],
  97: [
    codeSample("手算一個 Prolog 查詢", "parent(ana, bo).\nparent(bo, cy).\ngrandparent(X, Z) :- parent(X, Y), parent(Y, Z).\n\n?- grandparent(ana, Who).\nWho = cy."),
    walk("按子目標順序找解","查詢讓 X = ana。","第一個 parent(ana, Y) 讓 Y = bo。","第二個 parent(bo, Who) 讓 Who = cy。若還有其他符合的事實，可以回溯找下一個解。")
  ]
};
const checks = {
  10:"讀未初始化值前，先看語言、儲存期和當下程式路徑。",
  12:"公式裡放欄數。若問位元組位址，再乘 sizeof(int) 並加上基址。",
  14:"用上一個 x 重新求值，並分辨 = 和 ==。",
  17:"若題目問最少次數，初始條件為假的情況要算進去。",
  19:"最後一次失敗的條件檢查也算一次。",
  22:"把函式本體中接收的名稱和呼叫式提供的值分開標示。",
  25:"若形參是指標或可共享的物件參照，修改形參與修改它指向的物件是兩件事。",
  28:"角色一、二、三各寫一個產物，閱卷者才看得出你理解階段。",
  32:"只說在另一台電腦執行，還不足以判定有無交叉編譯。要說清目標平台。",
  44:"分清楚建置時用來宣告介面的資訊，以及執行時真正載入的共享實作。",
  52:"名稱中的數字和雙字元運算子可以留在同一 token。",
  57:"每個符號都合法時，仍可能缺一個運算元或右括號。",
  63:"若題目指定右遞迴文法，優先順序和連續同級運算的分組都依給定規則。",
  64:"只畫 +、*、x、y、z 通常是 AST。題目要 parse tree 時，補上產生式的非終結符。",
  72:"看到相同名字也要確認宣告是否來自同一個作用域。",
  80:"最佳化前後要保留可觀察行為，再比較指令或資源成本。",
  91:"單核心交錯也會發生讀到舊值的情況。",
  93:"只鎖住寫回而把讀取留在外面，仍可能由同一舊值各算一次。",
  96:"空子句與空的子句集合不同。前者為假，後者沒有尚須滿足的限制。",
  97:"規則內沒有出現在 head 的 Y 是中間變數。查詢的結果應只列需要回傳的繫結。"
};
StudySite.registerCourseLessons?.("lecture-07",Object.fromEntries(rows.map(([, , summary, example],index) => {
  const page = index+1;
  return [page,{summary,sections:[explain("例子與推理",example),...(expanded[page] ?? [])],check:checks[page]}];
})));

})();
