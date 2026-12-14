/**
 * The 15 evaluation questions. Per the product decision they exist in Arabic only
 * (shown as-is in both UI languages and in the PDF reports). Ratings are 1-10.
 */
export const EVALUATION_QUESTIONS: readonly string[] = [
  'كان المدرب على دراية ومعرفة والمام كافي بمواضيع البرنامج',
  'نجح المدرب في ايصال المعلومة الى المتدربين بسهولة',
  'كان المدرب ذو مقدرة على احداث التفاعل والمشاركة البناءة وادارة النقاشات كما كان متمكنا في ادارة المدخلات والاستفسارات',
  'استطاع المدرب ربط المادة التدريبية بالواقع العملي للمتدربين',
  'استخدام المدرب وسائل وانشطة تدريبية مختلفة في تزويد المشاركين بالمهارات',
  'كانت المادة التدريبية المستخدمة ملائمة ومنسجمة مع اهداف البرنامج',
  'كانت المواضيع العلمية للبرنامج منظمة ومرتبطة بشكل منطقي مما سهل عملية التعلم المطلوبة',
  'سلامة وسلاسة اللغة التي كتبت بها المادة التدريبية',
  'المادة التي تم طرحها وتناولها غطت مفردات البرنامج',
  'التكنولوجيا الحديثة التي تم طرحها في البرنامج',
  'الاشعار بوقت تنفيذ البرنامج التدريبي ومكان انعقاد كان مناسب',
  'القاعات التدريبية وفرت بيئة تعليمية مريحة',
  'مكان ووقت وانعقاد البرنامج ساهم في زيادة فاعلية البرنامج',
  'تنظيم برنامج كان مناسبا من حيث (فترات الاستراحة ,مستلزمات التدريب ,الخ)',
  'مدة البرنامج كانت كافية لتغطية كافة اهداف الدورة التدريبية',
];

export const QUESTION_COUNT = EVALUATION_QUESTIONS.length;
export const RATING_MIN = 1;
export const RATING_MAX = 10;

/** Property names `evQ1` … `evQ15`. */
export const QUESTION_KEYS = [
  'evQ1', 'evQ2', 'evQ3', 'evQ4', 'evQ5', 'evQ6', 'evQ7', 'evQ8',
  'evQ9', 'evQ10', 'evQ11', 'evQ12', 'evQ13', 'evQ14', 'evQ15',
] as const;
export type QuestionKey = (typeof QUESTION_KEYS)[number];

/** `AVG(e.ev_q_1) AS q1`, … one select per question, for raw average queries. */
export function questionAverageSelects(alias: string): string[] {
  return Array.from({ length: QUESTION_COUNT }, (_, i) => `AVG(${alias}.ev_q_${i + 1}) AS q${i + 1}`);
}
