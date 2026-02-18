'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { Play, Pause, RotateCcw, Shuffle, ChevronDown, Zap, Timer, BarChart3 } from 'lucide-react';

type ArrayBar = {
  value: number;
  state: 'default' | 'comparing' | 'swapping' | 'sorted' | 'pivot';
};

type Algorithm = 'bubble' | 'selection' | 'insertion' | 'merge' | 'quick' | 'heap';

type AnimationStep = {
  type: 'compare' | 'swap' | 'overwrite' | 'sorted' | 'pivot';
  indices: number[];
  values?: number[];
};

const algorithmInfo: Record<Algorithm, { name: string; time: string; space: string; description: string }> = {
  bubble: {
    name: 'Bubble Sort',
    time: 'O(n²)',
    space: 'O(1)',
    description: 'Repeatedly steps through the list, compares adjacent elements, and swaps them if in wrong order.',
  },
  selection: {
    name: 'Selection Sort',
    time: 'O(n²)',
    space: 'O(1)',
    description: 'Finds the minimum element and moves it to the sorted portion of the array.',
  },
  insertion: {
    name: 'Insertion Sort',
    time: 'O(n²)',
    space: 'O(1)',
    description: 'Builds the sorted array one element at a time by inserting each into its correct position.',
  },
  merge: {
    name: 'Merge Sort',
    time: 'O(n log n)',
    space: 'O(n)',
    description: 'Divides array into halves, recursively sorts them, then merges the sorted halves.',
  },
  quick: {
    name: 'Quick Sort',
    time: 'O(n log n)',
    space: 'O(log n)',
    description: 'Picks a pivot, partitions elements around it, then recursively sorts the partitions.',
  },
  heap: {
    name: 'Heap Sort',
    time: 'O(n log n)',
    space: 'O(1)',
    description: 'Builds a max-heap, then repeatedly extracts the maximum to build the sorted array.',
  },
};

function generateArray(size: number): number[] {
  const arr: number[] = [];
  for (let i = 0; i < size; i++) {
    arr.push(Math.floor(Math.random() * 95) + 5);
  }
  return arr;
}

// Sorting algorithm generators that yield animation steps
function* bubbleSortGenerator(arr: number[]): Generator<AnimationStep, void, unknown> {
  const array = [...arr];
  const n = array.length;
  
  for (let i = 0; i < n - 1; i++) {
    for (let j = 0; j < n - i - 1; j++) {
      yield { type: 'compare', indices: [j, j + 1] };
      
      if (array[j] > array[j + 1]) {
        yield { type: 'swap', indices: [j, j + 1], values: [array[j + 1], array[j]] };
        [array[j], array[j + 1]] = [array[j + 1], array[j]];
      }
    }
    yield { type: 'sorted', indices: [n - i - 1] };
  }
  yield { type: 'sorted', indices: [0] };
}

function* selectionSortGenerator(arr: number[]): Generator<AnimationStep, void, unknown> {
  const array = [...arr];
  const n = array.length;
  
  for (let i = 0; i < n - 1; i++) {
    let minIdx = i;
    
    for (let j = i + 1; j < n; j++) {
      yield { type: 'compare', indices: [minIdx, j] };
      if (array[j] < array[minIdx]) {
        minIdx = j;
      }
    }
    
    if (minIdx !== i) {
      yield { type: 'swap', indices: [i, minIdx], values: [array[minIdx], array[i]] };
      [array[i], array[minIdx]] = [array[minIdx], array[i]];
    }
    yield { type: 'sorted', indices: [i] };
  }
  yield { type: 'sorted', indices: [n - 1] };
}

function* insertionSortGenerator(arr: number[]): Generator<AnimationStep, void, unknown> {
  const array = [...arr];
  const n = array.length;
  
  yield { type: 'sorted', indices: [0] };
  
  for (let i = 1; i < n; i++) {
    const key = array[i];
    let j = i - 1;
    
    while (j >= 0 && array[j] > key) {
      yield { type: 'compare', indices: [j, j + 1] };
      yield { type: 'overwrite', indices: [j + 1], values: [array[j]] };
      array[j + 1] = array[j];
      j--;
    }
    
    yield { type: 'overwrite', indices: [j + 1], values: [key] };
    array[j + 1] = key;
    
    for (let k = 0; k <= i; k++) {
      yield { type: 'sorted', indices: [k] };
    }
  }
}

function* mergeSortGenerator(arr: number[]): Generator<AnimationStep, void, unknown> {
  const array = [...arr];
  
  function* mergeSort(start: number, end: number): Generator<AnimationStep, void, unknown> {
    if (start >= end) return;
    
    const mid = Math.floor((start + end) / 2);
    yield* mergeSort(start, mid);
    yield* mergeSort(mid + 1, end);
    yield* merge(start, mid, end);
  }
  
  function* merge(start: number, mid: number, end: number): Generator<AnimationStep, void, unknown> {
    const left = array.slice(start, mid + 1);
    const right = array.slice(mid + 1, end + 1);
    
    let i = 0, j = 0, k = start;
    
    while (i < left.length && j < right.length) {
      yield { type: 'compare', indices: [start + i, mid + 1 + j] };
      
      if (left[i] <= right[j]) {
        yield { type: 'overwrite', indices: [k], values: [left[i]] };
        array[k] = left[i];
        i++;
      } else {
        yield { type: 'overwrite', indices: [k], values: [right[j]] };
        array[k] = right[j];
        j++;
      }
      k++;
    }
    
    while (i < left.length) {
      yield { type: 'overwrite', indices: [k], values: [left[i]] };
      array[k] = left[i];
      i++;
      k++;
    }
    
    while (j < right.length) {
      yield { type: 'overwrite', indices: [k], values: [right[j]] };
      array[k] = right[j];
      j++;
      k++;
    }
    
    for (let idx = start; idx <= end; idx++) {
      yield { type: 'sorted', indices: [idx] };
    }
  }
  
  yield* mergeSort(0, array.length - 1);
}

function* quickSortGenerator(arr: number[]): Generator<AnimationStep, void, unknown> {
  const array = [...arr];
  
  function* quickSort(low: number, high: number): Generator<AnimationStep, void, unknown> {
    if (low < high) {
      const pi: number = yield* partition(low, high);
      yield* quickSort(low, pi - 1);
      yield* quickSort(pi + 1, high);
    } else if (low === high) {
      yield { type: 'sorted', indices: [low] };
    }
  }
  
  function* partition(low: number, high: number): Generator<AnimationStep, number, unknown> {
    const pivot = array[high];
    yield { type: 'pivot', indices: [high] };
    
    let i = low - 1;
    
    for (let j = low; j < high; j++) {
      yield { type: 'compare', indices: [j, high] };
      
      if (array[j] < pivot) {
        i++;
        if (i !== j) {
          yield { type: 'swap', indices: [i, j], values: [array[j], array[i]] };
          [array[i], array[j]] = [array[j], array[i]];
        }
      }
    }
    
    yield { type: 'swap', indices: [i + 1, high], values: [array[high], array[i + 1]] };
    [array[i + 1], array[high]] = [array[high], array[i + 1]];
    yield { type: 'sorted', indices: [i + 1] };
    
    return i + 1;
  }
  
  yield* quickSort(0, array.length - 1);
}

function* heapSortGenerator(arr: number[]): Generator<AnimationStep, void, unknown> {
  const array = [...arr];
  const n = array.length;
  
  function* heapify(size: number, root: number): Generator<AnimationStep, void, unknown> {
    let largest = root;
    const left = 2 * root + 1;
    const right = 2 * root + 2;
    
    if (left < size) {
      yield { type: 'compare', indices: [largest, left] };
      if (array[left] > array[largest]) {
        largest = left;
      }
    }
    
    if (right < size) {
      yield { type: 'compare', indices: [largest, right] };
      if (array[right] > array[largest]) {
        largest = right;
      }
    }
    
    if (largest !== root) {
      yield { type: 'swap', indices: [root, largest], values: [array[largest], array[root]] };
      [array[root], array[largest]] = [array[largest], array[root]];
      yield* heapify(size, largest);
    }
  }
  
  // Build max heap
  for (let i = Math.floor(n / 2) - 1; i >= 0; i--) {
    yield* heapify(n, i);
  }
  
  // Extract elements from heap
  for (let i = n - 1; i > 0; i--) {
    yield { type: 'swap', indices: [0, i], values: [array[i], array[0]] };
    [array[0], array[i]] = [array[i], array[0]];
    yield { type: 'sorted', indices: [i] };
    yield* heapify(i, 0);
  }
  yield { type: 'sorted', indices: [0] };
}

const sortGenerators: Record<Algorithm, (arr: number[]) => Generator<AnimationStep, void, unknown>> = {
  bubble: bubbleSortGenerator,
  selection: selectionSortGenerator,
  insertion: insertionSortGenerator,
  merge: mergeSortGenerator,
  quick: quickSortGenerator,
  heap: heapSortGenerator,
};

export default function SortingVisualizer() {
  const [arraySize, setArraySize] = useState(50);
  const [speed, setSpeed] = useState(50);
  const [algorithm, setAlgorithm] = useState<Algorithm>('quick');
  const [array, setArray] = useState<ArrayBar[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [isSorted, setIsSorted] = useState(false);
  const [comparisons, setComparisons] = useState(0);
  const [swaps, setSwaps] = useState(0);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  
  const generatorRef = useRef<Generator<AnimationStep, void, unknown> | null>(null);
  const animationRef = useRef<number | null>(null);
  const isPausedRef = useRef(false);

  const initializeArray = useCallback(() => {
    const newArray = generateArray(arraySize).map(value => ({
      value,
      state: 'default' as const,
    }));
    setArray(newArray);
    setIsSorted(false);
    setComparisons(0);
    setSwaps(0);
    generatorRef.current = null;
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
    }
    setIsRunning(false);
    isPausedRef.current = false;
  }, [arraySize]);

  useEffect(() => {
    initializeArray();
  }, [initializeArray]);

  const getDelay = useCallback(() => {
    // Map speed (1-100) to delay (500ms-1ms) with exponential curve
    return Math.max(1, Math.floor(500 * Math.pow(0.95, speed)));
  }, [speed]);

  const runAnimation = useCallback(() => {
    if (!generatorRef.current || isPausedRef.current) return;

    const result = generatorRef.current.next();
    
    if (result.done) {
      setArray(prev => prev.map(bar => ({ ...bar, state: 'sorted' })));
      setIsRunning(false);
      setIsSorted(true);
      return;
    }

    const step = result.value;
    
    setArray(prev => {
      const newArray: ArrayBar[] = prev.map(bar => ({
        ...bar,
        state: (bar.state === 'sorted' ? 'sorted' : 'default') as ArrayBar['state'],
      }));

      if (step.type === 'compare') {
        setComparisons(c => c + 1);
        step.indices.forEach(idx => {
          if (newArray[idx]) newArray[idx].state = 'comparing';
        });
      } else if (step.type === 'swap' && step.values) {
        setSwaps(s => s + 1);
        newArray[step.indices[0]].value = step.values[0];
        newArray[step.indices[1]].value = step.values[1];
        step.indices.forEach(idx => {
          if (newArray[idx]) newArray[idx].state = 'swapping';
        });
      } else if (step.type === 'overwrite' && step.values) {
        newArray[step.indices[0]].value = step.values[0];
        newArray[step.indices[0]].state = 'swapping';
      } else if (step.type === 'sorted') {
        step.indices.forEach(idx => {
          if (newArray[idx]) newArray[idx].state = 'sorted';
        });
      } else if (step.type === 'pivot') {
        step.indices.forEach(idx => {
          if (newArray[idx]) newArray[idx].state = 'pivot';
        });
      }

      return newArray;
    });

    const delay = getDelay();
    animationRef.current = window.setTimeout(() => {
      animationRef.current = requestAnimationFrame(runAnimation);
    }, delay) as unknown as number;
  }, [getDelay]);

  const startSort = useCallback(() => {
    if (isSorted) {
      initializeArray();
      return;
    }

    if (!generatorRef.current) {
      const values = array.map(bar => bar.value);
      generatorRef.current = sortGenerators[algorithm](values);
    }

    isPausedRef.current = false;
    setIsRunning(true);
    runAnimation();
  }, [algorithm, array, isSorted, initializeArray, runAnimation]);

  const pauseSort = useCallback(() => {
    isPausedRef.current = true;
    setIsRunning(false);
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
      clearTimeout(animationRef.current);
    }
  }, []);

  const resetSort = useCallback(() => {
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
      clearTimeout(animationRef.current);
    }
    initializeArray();
  }, [initializeArray]);

  const getBarColor = (state: ArrayBar['state']) => {
    switch (state) {
      case 'comparing':
        return 'bg-yellow-400';
      case 'swapping':
        return 'bg-red-500';
      case 'sorted':
        return 'bg-green-500';
      case 'pivot':
        return 'bg-purple-500';
      default:
        return 'bg-blue-500';
    }
  };

  const info = algorithmInfo[algorithm];

  return (
    <main className="min-h-screen bg-neutral-950 text-white">
      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-semibold tracking-tight mb-2">Sorting Visualizer</h1>
          <p className="text-neutral-400">
            Watch sorting algorithms in action. Compare different approaches to organizing data.
          </p>
        </div>

        {/* Controls */}
        <div className="bg-neutral-900 rounded-lg p-4 mb-6 border border-neutral-800">
          <div className="flex flex-wrap gap-4 items-center">
            {/* Algorithm Dropdown */}
            <div className="relative">
              <button
                onClick={() => setDropdownOpen(!dropdownOpen)}
                disabled={isRunning}
                className="flex items-center gap-2 px-4 py-2 bg-neutral-800 hover:bg-neutral-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors min-w-[180px] justify-between"
              >
                <span>{info.name}</span>
                <ChevronDown className={`w-4 h-4 transition-transform ${dropdownOpen ? 'rotate-180' : ''}`} />
              </button>
              
              {dropdownOpen && (
                <div className="absolute top-full left-0 mt-1 w-full bg-neutral-800 border border-neutral-700 rounded-lg overflow-hidden z-10 shadow-lg">
                  {(Object.keys(algorithmInfo) as Algorithm[]).map((algo) => (
                    <button
                      key={algo}
                      onClick={() => {
                        setAlgorithm(algo);
                        setDropdownOpen(false);
                        if (!isRunning) {
                          generatorRef.current = null;
                          setArray(prev => prev.map(bar => ({ ...bar, state: 'default' })));
                          setComparisons(0);
                          setSwaps(0);
                          setIsSorted(false);
                        }
                      }}
                      className={`w-full px-4 py-2 text-left hover:bg-neutral-700 transition-colors ${
                        algo === algorithm ? 'bg-neutral-700' : ''
                      }`}
                    >
                      {algorithmInfo[algo].name}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Array Size */}
            <div className="flex items-center gap-3">
              <label className="text-sm text-neutral-400 whitespace-nowrap">Size: {arraySize}</label>
              <input
                type="range"
                min="10"
                max="200"
                value={arraySize}
                onChange={(e) => setArraySize(Number(e.target.value))}
                disabled={isRunning}
                className="w-24 accent-blue-500"
              />
            </div>

            {/* Speed */}
            <div className="flex items-center gap-3">
              <label className="text-sm text-neutral-400 whitespace-nowrap">Speed: {speed}%</label>
              <input
                type="range"
                min="1"
                max="100"
                value={speed}
                onChange={(e) => setSpeed(Number(e.target.value))}
                className="w-24 accent-blue-500"
              />
            </div>

            {/* Action Buttons */}
            <div className="flex gap-2 ml-auto">
              <button
                onClick={resetSort}
                className="p-2 bg-neutral-800 hover:bg-neutral-700 rounded-lg transition-colors"
                title="Reset"
              >
                <RotateCcw className="w-5 h-5" />
              </button>
              
              <button
                onClick={initializeArray}
                disabled={isRunning}
                className="p-2 bg-neutral-800 hover:bg-neutral-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors"
                title="Shuffle"
              >
                <Shuffle className="w-5 h-5" />
              </button>

              <button
                onClick={isRunning ? pauseSort : startSort}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 rounded-lg transition-colors"
              >
                {isRunning ? (
                  <>
                    <Pause className="w-5 h-5" />
                    Pause
                  </>
                ) : (
                  <>
                    <Play className="w-5 h-5" />
                    {isSorted ? 'Reset' : 'Start'}
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Algorithm Info */}
        <div className="bg-neutral-900 rounded-lg p-4 mb-6 border border-neutral-800">
          <div className="flex flex-wrap gap-6 items-start">
            <div className="flex-1 min-w-[200px]">
              <h2 className="text-lg font-medium mb-1">{info.name}</h2>
              <p className="text-sm text-neutral-400">{info.description}</p>
            </div>
            
            <div className="flex gap-6 text-sm">
              <div className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-yellow-400" />
                <span className="text-neutral-400">Time:</span>
                <span className="font-mono">{info.time}</span>
              </div>
              <div className="flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-blue-400" />
                <span className="text-neutral-400">Space:</span>
                <span className="font-mono">{info.space}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="flex gap-4 mb-4">
          <div className="bg-neutral-900 rounded-lg px-4 py-2 border border-neutral-800">
            <span className="text-neutral-400 text-sm mr-2">Comparisons:</span>
            <span className="font-mono text-yellow-400">{comparisons.toLocaleString()}</span>
          </div>
          <div className="bg-neutral-900 rounded-lg px-4 py-2 border border-neutral-800">
            <span className="text-neutral-400 text-sm mr-2">Swaps:</span>
            <span className="font-mono text-red-400">{swaps.toLocaleString()}</span>
          </div>
        </div>

        {/* Visualization */}
        <div className="bg-neutral-900 rounded-lg p-4 border border-neutral-800">
          <div className="flex items-end justify-center gap-[1px] h-[400px]">
            {array.map((bar, idx) => (
              <div
                key={idx}
                className={`${getBarColor(bar.state)} transition-all duration-75`}
                style={{
                  height: `${bar.value}%`,
                  width: `${Math.max(2, Math.floor(800 / arraySize))}px`,
                }}
              />
            ))}
          </div>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap gap-4 mt-4 text-sm">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-blue-500 rounded" />
            <span className="text-neutral-400">Unsorted</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-yellow-400 rounded" />
            <span className="text-neutral-400">Comparing</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-red-500 rounded" />
            <span className="text-neutral-400">Swapping</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-purple-500 rounded" />
            <span className="text-neutral-400">Pivot</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-green-500 rounded" />
            <span className="text-neutral-400">Sorted</span>
          </div>
        </div>
      </div>
    </main>
  );
}
