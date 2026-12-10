// The help drawer: every page has one, closed by default.
module.exports = [
['help.title','Help','مساعدة'],
['help.open','Help: {page}','مساعدة: {page}'],
['help.source','From the requirements:','من المتطلبات:'],
['help.why','Where does this come from?','من أين جاء هذا؟'],
["help.flow.default","A simulated sign-in step. In the real system this page belongs to the identity platform, not to the app.","خطوة دخول محاكاة. في النظام الحقيقي هذه الصفحة تتبع منصة الهوية وليس التطبيق."],
["help.flow.customer","Every member of the public signs in with UAE PASS. Only people who already had an account in one of the four older ADAFSA applications use email and password, until they link UAE PASS (SRS-SS-IAMAUTH 4.4; FRS-UDP-UM V1.0 section 3).","كل فرد من الجمهور يدخل عبر UAE PASS. ولا يستخدم البريد وكلمة المرور إلا من لديه حساب سابق في أحد تطبيقات الهيئة الأربعة القديمة، إلى أن يربط UAE PASS (SRS-SS-IAMAUTH 4.4؛ FRS-UDP-UM V1.0 القسم 3)."],
["help.flow.forgot","Reset for an old application account only: a one-time code to the registered email or mobile, then a new password. UAE PASS and staff passwords are never reset here (FR-LOC-04).","استعادة كلمة المرور للحساب القديم فقط: رمز لمرة واحدة إلى البريد أو الجوال المسجّل، ثم كلمة مرور جديدة. كلمات مرور UAE PASS والموظفين لا تُستعاد هنا (FR-LOC-04)."],
["help.flow.link","Linking your old account to UAE PASS keeps one identity and your application membership. After linking, your level follows the method you sign in with (FR-LOC-06, FR-LOC-07).","ربط حسابك القديم بـ UAE PASS يُبقي هوية واحدة وعضويتك في التطبيق. بعد الربط يتبع مستواك طريقة الدخول التي تستخدمها (FR-LOC-06، FR-LOC-07)."],
["help.flow.local","For users of Learning Hub, Smart Subsidy Feed, CFMS or ZADNA Rating: username, email or mobile, password and a one-time code. Repeated failures lock the account for a while (FR-LOC-01 to FR-LOC-05).","لمستخدمي Learning Hub (منصة التدريب) ومنصة موردي الأعلاف المدعومة (Smart Subsidy Feed) ونظام إدارة الأعلاف المركبة (CFMS) وZADNA Rating (تقييم زادنا): اسم المستخدم أو البريد أو الجوال، وكلمة المرور، ورمز لمرة واحدة. تكرار الخطأ يقفل الحساب مدة (FR-LOC-01 إلى FR-LOC-05)."],
["help.flow.uaePass","A simulation of UAE PASS: type your Emirates ID, email or mobile, tap the matching number on your phone and agree to share your data. Back at ADAFSA you are classified from the verified data (SRS-SS-IAMAUTH 5.3, FR-CU-02).","محاكاة لـ UAE PASS: اكتب رقم الهوية أو البريد أو الجوال، واضغط الرقم المطابق في هاتفك، ووافق على مشاركة بياناتك. عند العودة إلى الهيئة تُصنَّف من البيانات الموثّقة (SRS-SS-IAMAUTH 5.3، FR-CU-02)."],
];
