import { useState, useRef, useEffect } from 'react';
import { STATES, INPUTS, mealyMachine, processTransition } from './automata/mealyMachine';

function App() {
  const [currentState, setCurrentState] = useState(STATES.IDLE);
  const [lastInput, setLastInput] = useState(null);
  const [logs, setLogs] = useState(['> SYSTEM READY. WAITING FOR INPUT TAPE...']);
  
  const [inputTape, setInputTape] = useState([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const logEndRef = useRef(null);

  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [logs]);

  const addToTape = (input) => {
    if (!isProcessing) setInputTape((prev) => [...prev, input]);
  };

  const clearTape = () => setInputTape([]);

  const handleSystemReset = () => {
    setCurrentState(STATES.IDLE);
    setLastInput(null);
    setInputTape([]);
    setLogs(['> NEW PASSENGER. SYSTEM RESET.']);
  };

  const processTape = async () => {
    if (inputTape.length === 0 || isProcessing) return;
    setIsProcessing(true);
    setLogs((prev) => [...prev, `> --- STARTING COMPUTATION ---`]);
    
    let runningState = currentState; 

    for (let i = 0; i < inputTape.length; i++) {
      const input = inputTape[i];
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      const { nextState, output } = processTransition(runningState, input);
      
      setCurrentState(nextState);
      setLastInput(input);
      setLogs((prev) => [...prev, `> READ [${input}]`, `> Trans: δ(${runningState.split('_')[0]}, ${input}) = ${nextState.split('_')[0]}`, `> Out:   λ = ${output}`]);
      
      runningState = nextState;
      setInputTape((prev) => prev.slice(1));

      if (runningState === STATES.COMPLETED || runningState === STATES.ERROR) {
        setLogs((prev) => [...prev, `> --- HALTED AT STATE: ${runningState.split('_')[0]} ---`]);
        break;
      }
    }
    
    if (runningState !== STATES.COMPLETED && runningState !== STATES.ERROR) {
      setLogs((prev) => [...prev, `> --- TAPE EMPTY. MACHINE AWAITING MORE INPUT ---`]);
    }
    
    setInputTape([]); 
    setIsProcessing(false);
  };

  // --- SVG GRAPH HELPERS ---
  const isEdgeActive = (inputsArray, toState) => inputsArray.includes(lastInput) && currentState === toState;

  const EdgeCurve = ({ startX, startY, controlX, controlY, endX, endY, inputs, label, toState, textOffsetX = 0, textOffsetY = -10 }) => {
    const active = isEdgeActive(inputs, toState);
    const midX = startX * 0.25 + controlX * 0.5 + endX * 0.25;
    const midY = startY * 0.25 + controlY * 0.5 + endY * 0.25;

    return (
      <g>
        <path d={`M ${startX},${startY} Q ${controlX},${controlY} ${endX},${endY}`} fill="none" stroke={active ? '#10B981' : '#374151'} strokeWidth={active ? 3 : 2} markerEnd={`url(#arrow-${active ? 'active' : 'inactive'})`} className="transition-all duration-300" />
        <rect x={midX + textOffsetX - label.length * 3.5} y={midY + textOffsetY - 12} width={label.length * 7} height={18} fill="#111827" rx={4} stroke={active ? '#10B981' : 'none'} strokeWidth="1" />
        <text x={midX + textOffsetX} y={midY + textOffsetY} fill={active ? '#10B981' : '#9CA3AF'} fontSize="11" textAnchor="middle" fontFamily="monospace" className="font-bold">
          {label}
        </text>
      </g>
    );
  };

  const EdgeLoop = ({ cx, cy, radius, inputs, label, state, orientation = 'top' }) => {
    const active = isEdgeActive(inputs, state);
    let path = '';
    let textX = cx;
    let textY = cy;

    if (orientation === 'top') {
      path = `M ${cx - 15},${cy - radius} C ${cx - 40},${cy - radius - 50} ${cx + 40},${cy - radius - 50} ${cx + 15},${cy - radius}`;
      textY = cy - radius - 55;
    } else if (orientation === 'bottom') {
      path = `M ${cx - 15},${cy + radius} C ${cx - 40},${cy + radius + 50} ${cx + 40},${cy + radius + 50} ${cx + 15},${cy + radius}`;
      textY = cy + radius + 60;
    }

    return (
      <g>
        <path d={path} fill="none" stroke={active ? '#10B981' : '#374151'} strokeWidth={active ? 3 : 2} markerEnd={`url(#arrow-${active ? 'active' : 'inactive'})`} className="transition-all duration-300" />
        <rect x={textX - label.length * 3.5} y={textY - 12} width={label.length * 7} height={18} fill="#111827" rx={4} stroke={active ? '#10B981' : 'none'} strokeWidth="1" />
        <text x={textX} y={textY} fill={active ? '#10B981' : '#9CA3AF'} fontSize="10" textAnchor="middle" fontFamily="monospace" className="font-bold">
          {label}
        </text>
      </g>
    );
  };

  const formatQ = (s) => s.split('_')[0];

  return (
    <div className="min-h-screen bg-gray-950 text-white p-6 font-sans flex flex-col gap-6">
      
      {/* HEADER */}
      <div className="flex justify-between items-end border-b border-gray-800 pb-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-100">Deterministic Mealy Transducer</h1>
          <p className="text-gray-400 mt-1 font-mono text-sm">Dual Path Architecture with Self-Transitions</p>
        </div>
        <button onClick={handleSystemReset} disabled={isProcessing} className="px-6 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 border border-gray-600 rounded font-bold transition-colors">
          REBOOT SYSTEM (NEW PASSENGER)
        </button>
      </div>

      {/* TOP ROW: Graph & Tables */}
      <div className="flex gap-6 h-[550px]">
        
        {/* LEFT: SVG GRAPH */}
        <div className="flex-[2] bg-gray-900 rounded-lg border border-gray-800 shadow-lg relative overflow-hidden">
          <div className="absolute top-2 left-2 text-xs text-gray-500 font-mono z-10">FORMAL STATE DIAGRAM</div>
          <svg viewBox="0 0 1100 600" className="w-full h-full absolute inset-0 mt-4">
            <defs>
              <marker id="arrow-inactive" markerWidth="10" markerHeight="10" refX="32" refY="5" orient="auto-start-reverse">
                <path d="M 0 0 L 10 5 L 0 10 z" fill="#374151" />
              </marker>
              <marker id="arrow-active" markerWidth="10" markerHeight="10" refX="32" refY="5" orient="auto-start-reverse">
                <path d="M 0 0 L 10 5 L 0 10 z" fill="#10B981" />
              </marker>
            </defs>

            {/* --- SELF LOOPS --- */}
            <EdgeLoop cx={300} cy={150} radius={45} inputs={[INPUTS.INVALID_SCAN]} label="InvalidScan/Reject" state={STATES.HAS_TICKET} orientation="top" />
            <EdgeLoop cx={550} cy={150} radius={45} inputs={[INPUTS.INVALID_SCAN]} label="InvalidScan/Reject" state={STATES.TRANSIT_TKT} orientation="top" />
            <EdgeLoop cx={800} cy={150} radius={45} inputs={[INPUTS.INVALID_SCAN]} label="InvalidScan/Reject" state={STATES.TKT_ADJUST} orientation="top" />
            <EdgeLoop cx={450} cy={450} radius={45} inputs={[INPUTS.INVALID_SCAN]} label="InvalidScan/Reject" state={STATES.TRANSIT_CARD} orientation="bottom" />
            <EdgeLoop cx={750} cy={450} radius={45} inputs={[INPUTS.INVALID_SCAN]} label="InvalidScan/Reject" state={STATES.CARD_LOW_BAL} orientation="bottom" />

            {/* --- EDGES --- */}
            {/* TICKET PATH (Top) */}
            <EdgeCurve startX={100} startY={300} controlX={150} controlY={150} endX={300} endY={150} inputs={[INPUTS.BUY_TKT]} label="BuyTkt / QR" toState={STATES.HAS_TICKET} textOffsetX={-30} textOffsetY={-5} />
            <EdgeCurve startX={300} startY={150} controlX={425} controlY={150} endX={550} endY={150} inputs={[INPUTS.SCAN_TKT_IN]} label="ScanIn / Open" toState={STATES.TRANSIT_TKT} textOffsetY={-15} />
            <EdgeCurve startX={550} startY={150} controlX={675} controlY={150} endX={800} endY={150} inputs={[INPUTS.SCAN_EXCEEDED]} label="Exceeded / Lock" toState={STATES.TKT_ADJUST} textOffsetY={-15} />
            
            {/* TICKET EXISTS */}
            <EdgeCurve startX={550} startY={150} controlX={750} controlY={250} endX={1000} endY={300} inputs={[INPUTS.SCAN_TKT_OUT]} label="ScanOut / Open" toState={STATES.COMPLETED} textOffsetX={20} textOffsetY={-10} />
            <EdgeCurve startX={800} startY={150} controlX={900} controlY={200} endX={1000} endY={300} inputs={[INPUTS.PAY_SURCHARGE]} label="PaySurcharge / Open" toState={STATES.COMPLETED} textOffsetX={30} textOffsetY={-5} />

            {/* CARD PATH (Bottom) */}
            <EdgeCurve startX={100} startY={300} controlX={200} controlY={450} endX={450} endY={450} inputs={[INPUTS.TAP_CARD_IN]} label="TapCardIn / Open" toState={STATES.TRANSIT_CARD} textOffsetX={-20} textOffsetY={20} />
            <EdgeCurve startX={450} startY={450} controlX={600} controlY={450} endX={750} endY={450} inputs={[INPUTS.TAP_CARD_OUT_LOW]} label="LowBal / Lock" toState={STATES.CARD_LOW_BAL} textOffsetY={20} />
            
            {/* CARD EXISTS */}
            <EdgeCurve startX={450} startY={450} controlX={700} controlY={350} endX={1000} endY={300} inputs={[INPUTS.TAP_CARD_OUT_OK]} label="TapCardOut / Deduct" toState={STATES.COMPLETED} textOffsetX={-10} textOffsetY={-20} />
            <EdgeCurve startX={750} startY={450} controlX={850} controlY={400} endX={1000} endY={300} inputs={[INPUTS.RECHARGE]} label="Recharge / Deduct" toState={STATES.COMPLETED} textOffsetX={30} textOffsetY={20} />

            {/* DROPS TO SINK STATE (Middle) */}
            <EdgeCurve startX={300} startY={150} controlX={350} controlY={250} endX={550} endY={300} inputs={[INPUTS.TIMEOUT, INPUTS.SCAN_WRONG_ENTRY]} label="Timeout, WrongEntry / Lock" toState={STATES.ERROR} textOffsetX={-40} textOffsetY={10} />
            <EdgeCurve startX={550} startY={150} controlX={550} controlY={200} endX={550} endY={300} inputs={[INPUTS.TIMEOUT]} label="Timeout / Alarm" toState={STATES.ERROR} textOffsetX={-45} textOffsetY={15} />
            <EdgeCurve startX={450} startY={450} controlX={500} controlY={375} endX={550} endY={300} inputs={[INPUTS.TIMEOUT]} label="Timeout / Alarm" toState={STATES.ERROR} textOffsetX={-45} textOffsetY={20} />

            {/* --- NODES --- */}
            <circle cx="100" cy="300" r="45" fill={currentState === STATES.IDLE ? '#374151' : '#111827'} stroke={currentState === STATES.IDLE ? '#9CA3AF' : '#374151'} strokeWidth="3" className="transition-all" />
            <text x="100" y="305" fill="white" fontSize="14" textAnchor="middle" fontWeight="bold">q0</text>

            <circle cx="300" cy="150" r="45" fill={currentState === STATES.HAS_TICKET ? '#1E3A8A' : '#111827'} stroke={currentState === STATES.HAS_TICKET ? '#60A5FA' : '#374151'} strokeWidth="3" className="transition-all" />
            <text x="300" y="155" fill="white" fontSize="14" textAnchor="middle" fontWeight="bold">q1</text>

            <circle cx="550" cy="150" r="45" fill={currentState === STATES.TRANSIT_TKT ? '#064E3B' : '#111827'} stroke={currentState === STATES.TRANSIT_TKT ? '#34D399' : '#374151'} strokeWidth="3" className="transition-all" />
            <text x="550" y="155" fill="white" fontSize="14" textAnchor="middle" fontWeight="bold">q2</text>

            <circle cx="800" cy="150" r="40" fill={currentState === STATES.TKT_ADJUST ? '#9A3412' : '#111827'} stroke={currentState === STATES.TKT_ADJUST ? '#FB923C' : '#374151'} strokeWidth="3" className="transition-all" />
            <text x="800" y="154" fill="#FFEDD5" fontSize="14" textAnchor="middle" fontWeight="bold">q5</text>

            <circle cx="450" cy="450" r="45" fill={currentState === STATES.TRANSIT_CARD ? '#064E3B' : '#111827'} stroke={currentState === STATES.TRANSIT_CARD ? '#34D399' : '#374151'} strokeWidth="3" className="transition-all" />
            <text x="450" y="455" fill="white" fontSize="14" textAnchor="middle" fontWeight="bold">q3</text>

            <circle cx="750" cy="450" r="40" fill={currentState === STATES.CARD_LOW_BAL ? '#9A3412' : '#111827'} stroke={currentState === STATES.CARD_LOW_BAL ? '#FB923C' : '#374151'} strokeWidth="3" className="transition-all" />
            <text x="750" y="454" fill="#FFEDD5" fontSize="14" textAnchor="middle" fontWeight="bold">q4</text>

            <circle cx="550" cy="300" r="40" fill={currentState === STATES.ERROR ? '#7F1D1D' : '#111827'} stroke={currentState === STATES.ERROR ? '#F87171' : '#374151'} strokeWidth="3" className="transition-all" />
            <text x="550" y="304" fill="#FECACA" fontSize="14" textAnchor="middle" fontWeight="bold">E1</text>

            <circle cx="1000" cy="300" r="45" fill={currentState === STATES.COMPLETED ? '#4C1D95' : '#111827'} stroke={currentState === STATES.COMPLETED ? '#A78BFA' : '#374151'} strokeWidth="3" className="transition-all" />
            <circle cx="1000" cy="300" r="38" fill="none" stroke={currentState === STATES.COMPLETED ? '#A78BFA' : '#374151'} strokeWidth="2" className="transition-all" />
            <text x="1000" y="305" fill="white" fontSize="14" textAnchor="middle" fontWeight="bold">q6</text>

          </svg>
        </div>

        {/* RIGHT: LAYMAN DEFINITIONS & TRANSITION TABLE */}
        <div className="flex-[1.5] flex flex-col gap-4 h-full">
          
          <div className="bg-gray-900 rounded-lg border border-gray-800 p-4 shadow-lg flex flex-col font-mono text-xs">
            <h2 className="text-gray-300 border-b border-gray-700 pb-2 mb-2 font-bold text-sm">STATE EXPLANATIONS</h2>
            <div className="grid grid-cols-2 gap-x-2 gap-y-2 text-gray-400">
              <p><span className="text-gray-300 font-bold">q0:</span> System Idle.</p>
              <p><span className="text-purple-400 font-bold">q6:</span> Exit Successful.</p>
              <p><span className="text-blue-400 font-bold">q1:</span> Paper QR active.</p>
              <p><span className="text-orange-400 font-bold">q5:</span> Traveled too far.</p>
              <p><span className="text-green-400 font-bold">q2:</span> Transit (Paper).</p>
              <p><span className="text-orange-400 font-bold">q4:</span> Card Low Balance.</p>
              <p><span className="text-green-400 font-bold">q3:</span> Transit (Card).</p>
              <p><span className="text-red-400 font-bold">E1:</span> Alarm Sink.</p>
            </div>
          </div>

          <div className="bg-gray-900 rounded-lg border border-gray-800 p-4 shadow-lg flex flex-col font-mono text-xs flex-1 overflow-hidden">
            <h2 className="text-gray-300 border-b border-gray-700 pb-2 mb-3 font-bold text-sm">FORMAL TRANSITION LOGIC</h2>
            <div className="overflow-y-auto flex-1 custom-scrollbar pr-2">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="text-blue-400 border-b border-gray-700 sticky top-0 bg-gray-900">
                    <th className="p-2">Current</th>
                    <th className="p-2">Input</th>
                    <th className="p-2">Next</th>
                    <th className="p-2">Output Action</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.keys(mealyMachine).map(state => 
                    Object.keys(mealyMachine[state]).map(input => {
                      const rowData = mealyMachine[state][input];
                      const isExactMatch = state === currentState && lastInput === input && !isProcessing;
                      const isPossibleMove = state === currentState;

                      return (
                        <tr key={`${state}-${input}`} className={`border-b border-gray-800 transition-colors ${isExactMatch ? 'bg-green-900/40 text-green-300' : isPossibleMove ? 'bg-gray-800 text-white' : 'text-gray-500 hover:bg-gray-800/50'}`}>
                          <td className="p-2 font-bold">{formatQ(state)}</td>
                          <td className="p-2 truncate max-w-[80px]" title={input}>{input}</td>
                          <td className="p-2">{formatQ(rowData.nextState)}</td>
                          <td className="p-2 truncate max-w-[150px]" title={rowData.output}>{rowData.output}</td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

      </div>

      {/* BOTTOM ROW: Controls & Terminal */}
      <div className="flex gap-6 h-[250px]">
        
        {/* LEFT: AUTOMATA STRING TAPE CONTROLS */}
        <div className="flex-[2] bg-gray-900 rounded-lg border border-gray-800 p-5 shadow-lg flex flex-col">
          <h2 className="text-gray-300 border-b border-gray-700 pb-2 mb-4 font-bold font-mono">INPUT STRING QUEUE (Σ*)</h2>
          
          <div className="flex gap-2 mb-4 h-12 overflow-x-auto items-center p-2 bg-gray-950 rounded border border-gray-800">
            {inputTape.length === 0 && <span className="text-gray-600 font-mono text-sm">[ Tape Empty - Enqueue Symbols Below ]</span>}
            {inputTape.map((inp, idx) => (
              <div key={idx} className="px-3 py-1 bg-gray-800 border border-gray-600 text-yellow-400 font-mono text-xs rounded whitespace-nowrap">
                {inp}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-6 gap-2 flex-1">
            {Object.values(INPUTS).map(input => (
              <button 
                key={input}
                onClick={() => addToTape(input)}
                disabled={isProcessing || currentState === STATES.COMPLETED || currentState === STATES.ERROR}
                className="bg-gray-800 hover:bg-gray-700 border border-gray-700 disabled:opacity-30 rounded font-mono text-[10px] text-gray-300 transition-colors px-1"
              >
                + {input.replace('SCAN_', '').replace('TAP_', '')}
              </button>
            ))}
          </div>

          <div className="flex gap-4 mt-4">
            <button onClick={clearTape} disabled={isProcessing} className="flex-1 p-2 bg-red-900/50 hover:bg-red-800 text-red-200 border border-red-900 rounded font-bold transition-colors tracking-widest text-sm">CLEAR QUEUE</button>
            <button onClick={processTape} disabled={isProcessing || inputTape.length === 0} className="flex-[2] p-2 bg-green-700 hover:bg-green-600 text-white rounded font-bold transition-colors shadow-[0_0_15px_rgba(21,128,61,0.5)] tracking-widest text-sm">PROCESS INPUT STRING</button>
          </div>
        </div>

        {/* RIGHT: MEALY LOG TERMINAL */}
        <div className="flex-[1] bg-black rounded-lg border border-gray-800 p-4 font-mono text-xs flex flex-col shadow-2xl relative overflow-hidden">
          <div className="text-gray-500 mb-2 border-b border-gray-800 pb-2 flex justify-between">
            <span>LIVE_COMPUTATION_LOG</span>
            {isProcessing && <span className="text-yellow-500 animate-pulse">PROCESSING...</span>}
          </div>
          <div className="overflow-y-auto flex-1 flex flex-col gap-1 pr-2 custom-scrollbar">
            {logs.map((log, index) => {
              let colorClass = 'text-gray-400';
              if (log.includes('λ')) colorClass = 'text-purple-400';
              if (log.includes('δ')) colorClass = 'text-yellow-400';
              if (log.includes('Alarm') || log.includes('Lock') || log.includes('HALTED') || log.includes('Reject')) colorClass = 'text-red-500 font-bold';
              if (log.includes('Opened') || log.includes('COMPLETED')) colorClass = 'text-green-500';
              if (log.includes('---')) colorClass = 'text-blue-500 mt-2 mb-2 font-bold';
              
              return <div key={index} className={`${colorClass}`}>{log}</div>;
            })}
            <div ref={logEndRef} />
          </div>
        </div>

      </div>

    </div>
  );
}

export default App;