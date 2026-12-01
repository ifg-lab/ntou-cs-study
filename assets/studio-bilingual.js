"use strict";

// Companion answers for the 2026 papers. The archive's worked answer and subtasks remain the source for calculations and tables.
const study2026ExamCompanion = {
  midterm: {
    1: { zh: "0x7FFF 加 0x1 後回存為 16 位元得到 0x8000，按二補數解讀為 −32768。", en: "Under the intended 16-bit convention, assigning 0x7FFF + 0x1 gives the bit pattern 0x8000. Interpreted as a signed two’s-complement value, the output is −32768." },
    2: { en: "(a) The frequencies of A, B, C, D, and E are 3, 2, 6, 4, and 10. Merge 2 + 3, 4 + 5, 6 + 9, and finally 10 + 15. With the lighter child on the left and branches labeled 0 and 1, one solution is E = 0, C = 10, D = 110, B = 1110, A = 1111. (b) The encoded length is 10×1 + 6×2 + 4×3 + 2×4 + 3×4 = 54 bits." },
    3: { en: "A CISC instruction set can provide complex instructions with a range of instruction lengths. Intel Core i7 implements an example, x86-64. RISC uses simpler, more regular instruction formats and commonly uses separate load and store instructions for memory access. Arm Cortex-A53 is an example." },
    4: { en: "Data transfer instructions move data among registers, memory, or I/O. Arithmetic and logic instructions perform operations such as addition and bitwise AND. Control instructions change the order of execution, for example with a branch or jump." },
    5: { zh: "程序管理負責安排 CPU 執行程序。記憶體管理負責配置及保護記憶體。裝置管理透過驅動程式控制 I/O 裝置。", en: "Process management schedules processes to use the CPU. Memory management allocates and protects memory. Device management controls I/O devices through drivers." },
    6: { zh: "(a) 縮短時間片可加快輪到其他程序，但切換次數及開銷比例增加。加長時間片則可減少切換，但其他程序可能等較久。(b) 一次儲存加還原共 20 ms。時間片 500 ms 時，20 ÷ 520 約 3.85%。時間片 100 ms 時，20 ÷ 120 約 16.67%。", en: "(a) A shorter time slice improves responsiveness but increases switching overhead. A longer time slice reduces switching frequency but may increase waiting. (b) A switch takes 10 + 10 = 20 ms. Overhead is 20/520 ≈ 3.85% for a 500 ms slice and 20/120 ≈ 16.67% for a 100 ms slice." },
    7: { en: "(a) Multiprogramming keeps several programs available so the CPU can run another one when the current one waits for I/O. (b) With preemption, the OS can interrupt a running process and assign the CPU to another. (c) The kernel is the privileged core of the OS that manages hardware and resources. (d) A time-sharing OS rotates among runnable users or processes in short slices to support interactive response." },
    8: { en: "In a deadlock, a set of processes cannot make progress because each is waiting for a resource held by another in the set. For example, one holds lock A and waits for B while the other does the reverse. In starvation, one process waits indefinitely for a resource while others can keep progressing, such as a low-priority task continuously passed over by higher-priority tasks." },
    9: { zh: "並行讓多項工作在同一段期間都有進展，例如單核心分時交替執行。平行讓不同工作在同一時刻運行，例如由不同 CPU 核心同時執行。作業系統透過排程與程序切換管理每個核心的工作，並可把可執行工作分配到多個核心。", en: "Concurrency lets several tasks make progress during the same period, for example by time-sharing a single core. Parallelism executes tasks at the same instant on different cores. An operating system schedules and switches tasks on each core and distributes runnable tasks across cores." }
  },
  "2026-quiz1": {
    1: "Instructions and data are stored in memory. The processor fetches instructions from memory and executes them. Loading different instruction sequences allows the same hardware to run different programs.",
    2: "(a) Treat A, B, C, and D as four variables, and include all sixteen rows in the truth table. The output is 1 at minterms 3, 6, 7, 11, 12, 13, 14, and 15. (b) The Karnaugh-map terms are AB, BC, and CD, so F = AB + BC + CD.",
    3: "Conventional mask ROM is programmed at manufacture. EPROM can be erased by ultraviolet light and programmed again. EEPROM can be erased and reprogrammed electrically. All three retain data without power.",
    4: "Under the intended 16-bit storage convention, 0x7FFF + 0x2 gives 0x8001. As a signed two’s-complement value this is 32769 − 65536 = −32767.",
    5: "With a bias of 3 and an explicit four-bit fractional mantissa truncated toward zero, normalize 0.3 as 0.100110… × 2⁻¹. The fields are 0 010 1001, decoding to 0.28125. If an implicit leading 1 and round-to-nearest are assumed instead, the fields are 0 001 0011 and decode to 0.296875.",
    9: "The program counter (PC) holds the address of the next instruction to fetch. The instruction register (IR) holds the fetched instruction for decoding or execution. Sequential execution advances the PC; a taken branch replaces it with the target address.",
    10: "Recover each missing bit by XORing the other three bits in its column. The recovered rows, in order, are 00110101, 11011111, 10111110, and 01010100. The XOR of all four bits in each completed column is zero."
  },
  "2026-quiz2": {
    1: "(a) Use the operand and addressing mode for each opcode in the table. In particular, 110A loads from memory at 0A, whereas 2000 loads the immediate value 00. (b) R1 counts down from 0A to 00 while R2 accumulates 0A + 09 + … + 01 = 37 in hexadecimal. At R1 = 00 the branch goes to 32, and the STORE writes 37 to memory address 4F.",
    2: "(a) Sequential execution takes 5 + 5 + 4 + 8 + 5 = 27 cycles. (b) Ignoring dependencies, start the instructions in cycles 1 through 5. The finish cycles are 5, 6, 6, 11, and 9, so all instructions complete by cycle 11.",
    3: "The disk is the bottleneck at 6 Gb/s. Using decimal units, 1 TB = 8000 Gb, so the transfer takes 8000/6 ≈ 1333.33 seconds, or about 22 minutes and 13.3 seconds.",
    4: "Memory-mapped I/O assigns device registers addresses in the address space so the CPU can access them with load and store instructions. DMA allows a controller to move a block of data once the CPU sets up the transfer.",
    5: "A parallel link sends bits simultaneously on multiple lines. A serial link sends successive bits on each lane. High-speed external links such as USB use serial transmission to reduce the number of signal lines and avoid timing skew among many parallel data lines.",
    6: "The sender presents the data and issues a request. The receiver reads the data when ready and returns an acknowledgment. The sender waits for the acknowledgment before advancing to the next transfer, allowing the two sides to operate at different speeds."
  }
};
study2026ExamCompanion["2026-quiz1"][6] = study2026ExamCompanion.midterm[2].en;
study2026ExamCompanion["2026-quiz1"][7] = study2026ExamCompanion.midterm[3].en;
study2026ExamCompanion["2026-quiz1"][8] = study2026ExamCompanion.midterm[4].en;
for (const [quiz, midterm] of [[7,5],[8,6],[9,7]]) {
  study2026ExamCompanion["2026-quiz2"][quiz] = study2026ExamCompanion.midterm[midterm];
}

function studyExamCompanion(paper, number, item) {
  const written = study2026ExamCompanion[paper === "2026-midterm" ? "midterm" : paper]?.[number];
  if (typeof written === "string") return { examEnglish: written };
  return written ? { exam: written.zh ?? item.exam, examEnglish: written.en } : {};
}
