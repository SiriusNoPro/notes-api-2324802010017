
require('dotenv').config();

const mongoose = require('mongoose');
const Note = require('../src/models/note');

function pick(result) {
  const r = Array.isArray(result)
    ? result[0]
    : result;

  return r.executionStats;
}

function row(stats) {
  return {
    docsExamined: stats.totalDocsExamined,
    keysExamined: stats.totalKeysExamined,
    returned: stats.nReturned,
    ms: stats.executionTimeMillis
  };
}

async function main() {
  await mongoose.connect(process.env.MONGODB_URI);

  // Bảo đảm chỉ mục tags_1 tồn tại
  await Note.createIndexes();

  const filter = { tags: 'docker' };

  // Trường hợp 1: Ép quét toàn bộ collection
  const scanResult = await Note.find(filter)
    .hint({ $natural: 1 })
    .explain('executionStats');

  // Trường hợp 2: Ép sử dụng chỉ mục tags_1
  const indexResult = await Note.find(filter)
    .hint({ tags: 1 })
    .explain('executionStats');

  // Tham khảo: MongoDB tự chọn phương án
  const autoResult = await Note.find(filter)
    .explain('executionStats');

  const scan = pick(scanResult);
  const idx = pick(indexResult);
  const auto = pick(autoResult);

  console.log('\n=== KET QUA DO CHI MUC ===');
  console.log('Truy van: { tags: "docker" }');

  console.table({
    'Quet toan bo': row(scan),
    'Dung chi muc': row(idx),
    'MongoDB tu chon': row(auto)
  });

  if (idx.totalDocsExamined > 0) {
    const ratio =
      scan.totalDocsExamined /
      idx.totalDocsExamined;

    const reduction =
      (1 - idx.totalDocsExamined /
        scan.totalDocsExamined) * 100;

    console.log(
      `Ty so giam docsExamined: ${ratio.toFixed(2)} lan`
    );
    console.log(
      `Ty le giam: ${reduction.toFixed(2)}%`
    );
  } else {
    console.log(
      'Index docExamined = 0; can phan tich covered query.'
    );
  }

  console.log(
    'Luu y: ms khong phai phep do benchmark day du.'
  );
}

main()
  .catch(err => {
    console.error('Loi explain:', err.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
