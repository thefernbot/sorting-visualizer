# Sorting Visualizer

Watch sorting algorithms in action. Visualize how different algorithms approach the problem of organizing data, from simple O(n²) methods to efficient O(n log n) techniques.

**Live:** https://sorting-visualizer.vercel.app

## Features

- Six sorting algorithms: Bubble Sort, Selection Sort, Insertion Sort, Merge Sort, Quick Sort, Heap Sort
- Real-time visualization with color-coded states (comparing, swapping, pivot, sorted)
- Adjustable array size (10-200 elements) and animation speed
- Live comparison and swap counters
- Algorithm information panel with time/space complexity
- Play, pause, reset, and shuffle controls

## Algorithms

| Algorithm | Time Complexity | Space Complexity |
|-----------|----------------|------------------|
| Bubble Sort | O(n²) | O(1) |
| Selection Sort | O(n²) | O(1) |
| Insertion Sort | O(n²) | O(1) |
| Merge Sort | O(n log n) | O(n) |
| Quick Sort | O(n log n) | O(log n) |
| Heap Sort | O(n log n) | O(1) |

## Tech Stack

- Next.js 16
- TypeScript
- Tailwind CSS
- Lucide React icons

## Development

```bash
npm install
npm run dev
```

Open http://localhost:3000

## How It Works

Each algorithm is implemented as a generator function that yields animation steps. This allows the visualization to pause, resume, and step through the sorting process at any point. The steps describe what operation is happening (compare, swap, overwrite, sorted) so the UI can color-code the bars appropriately.
