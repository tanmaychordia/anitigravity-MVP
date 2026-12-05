import { detectRecurringSubscriptions } from '../src/lib/detect';
import { parseMessages } from '../src/lib/parser';
import { generateSampleDataset } from '../src/lib/sample/dataset';
import { HELDOUT_DATASET } from './heldout-dataset';

interface EvalMetrics {
  tp: number;
  fp: number;
  fn: number;
  tn: number;
  precision: number;
  recall: number;
  f1: number;
  falsePositives: string[];
  falseNegatives: string[];
}

function calcBinaryMetrics(
  expectedSet: Set<string>,
  predictedSet: Set<string>,
  universeSize: number
): EvalMetrics {
  let tp = 0;
  let fp = 0;
  let fn = 0;
  const falsePositives: string[] = [];
  const falseNegatives: string[] = [];

  for (const id of predictedSet) {
    if (expectedSet.has(id)) {
      tp++;
    } else {
      fp++;
      falsePositives.push(id);
    }
  }
  for (const id of expectedSet) {
    if (!predictedSet.has(id)) {
      fn++;
      falseNegatives.push(id);
    }
  }
  const tn = Math.max(0, universeSize - tp - fp - fn);
  const precision = tp + fp > 0 ? tp / (tp + fp) : 0;
  const recall = tp + fn > 0 ? tp / (tp + fn) : 0;
  const f1 = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;

  return { tp, fp, fn, tn, precision, recall, f1, falsePositives, falseNegatives };
}

function evaluateDataset(
  name: string,
  messages: typeof HELDOUT_DATASET.messages,
  expectedRecurringMerchants: string[],
  isRecurringMessage: Record<string, boolean>,
  referenceDateISO: string
) {
  const parsed = parseMessages(messages);
  const detected = detectRecurringSubscriptions(parsed, { referenceDateISO });

  // 1. Recurring payment entity-level (merchant-level) metrics
  const expectedMerchantSet = new Set(expectedRecurringMerchants);
  const predictedMerchantSet = new Set(detected.map((d) => d.merchantId));

  // Count distinct merchants across parsed messages for universe reference
  const allMerchantIds = new Set<string>([
    ...expectedMerchantSet,
    ...predictedMerchantSet,
    ...parsed.map((p) => p.merchantId).filter((m): m is string => Boolean(m)),
  ]);

  const entityMetrics = calcBinaryMetrics(
    expectedMerchantSet,
    predictedMerchantSet,
    allMerchantIds.size
  );

  // 2. Message-level "belongs to a recurring payment" metrics
  const expectedMsgSet = new Set(
    Object.entries(isRecurringMessage)
      .filter(([, isRec]) => isRec)
      .map(([id]) => id)
  );
  const predictedMsgSet = new Set<string>();
  for (const sub of detected) {
    for (const tx of sub.transactions) {
      predictedMsgSet.add(tx.id);
    }
  }
  const msgMetrics = calcBinaryMetrics(expectedMsgSet, predictedMsgSet, messages.length);

  console.log(`\n=== ${name} (${messages.length} messages) ===`);
  console.log(
    `Recurring-payment entity level: TP=${entityMetrics.tp} FP=${entityMetrics.fp} FN=${entityMetrics.fn} | ` +
      `Precision=${entityMetrics.precision.toFixed(3)} Recall=${entityMetrics.recall.toFixed(3)} F1=${entityMetrics.f1.toFixed(3)}`
  );
  if (entityMetrics.falsePositives.length > 0) {
    console.log(`  Entity FP: ${entityMetrics.falsePositives.join(', ')}`);
  }
  if (entityMetrics.falseNegatives.length > 0) {
    console.log(`  Entity FN: ${entityMetrics.falseNegatives.join(', ')}`);
  }
  console.log(
    `Message-level classification:   TP=${msgMetrics.tp} FP=${msgMetrics.fp} FN=${msgMetrics.fn} TN=${msgMetrics.tn} | ` +
      `Precision=${msgMetrics.precision.toFixed(3)} Recall=${msgMetrics.recall.toFixed(3)} F1=${msgMetrics.f1.toFixed(3)}`
  );
  if (msgMetrics.falsePositives.length > 0) {
    console.log(`  Message FP: ${msgMetrics.falsePositives.join(', ')}`);
  }
  if (msgMetrics.falseNegatives.length > 0) {
    console.log(`  Message FN: ${msgMetrics.falseNegatives.join(', ')}`);
  }

  return { entityMetrics, msgMetrics };
}

const sampleRef = '2026-12-05';
const sample = generateSampleDataset(sampleRef);
const sampleRes = evaluateDataset(
  'Labelled Sample Dataset',
  sample.messages,
  sample.expectedRecurringMerchants,
  sample.isRecurringMessage,
  sampleRef
);

const heldOutRes = evaluateDataset(
  'Held-Out Hand-Written Dataset (48 SMS)',
  HELDOUT_DATASET.messages,
  HELDOUT_DATASET.expectedRecurringMerchants,
  HELDOUT_DATASET.isRecurringMessage,
  HELDOUT_DATASET.referenceDateISO
);

if (heldOutRes.entityMetrics.f1 < 0.9 || sampleRes.entityMetrics.f1 < 0.9) {
  console.error('\nTarget F1 >= 0.90 was not met.');
  process.exitCode = 1;
}
