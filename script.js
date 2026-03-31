// ============================
// إعداد Supabase
// ============================
const SUPABASE_URL = 'https://edboafdzdoeidfrwarkc.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVkYm9hZmR6ZG9laWRmcndhcmtjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQ2Nzk1MTUsImV4cCI6MjA5MDI1NTUxNX0.sdEIty8B8Y5JPKkUxegARIRN_ka2EaOw9X71c5atCus';
const _supabase = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

var familyChart;
var allPersons = [];
var currentMode = "";
var selectedPersonId = null;


// ============================
// تحميل كل شيء
// ============================
async function loadAll() {
    await loadFamilyTree();
    await loadDropdowns();
}

// ============================
// تحميل الشجرة
// ============================
async function loadFamilyTree() {

    const { data: pData } = await _supabase.from('Persons').select('*');
    const { data: rData } = await _supabase.from('Relationships').select('*');

    if (!pData) return;

    allPersons = pData;

    var nodes = [];
    var nodeMap = {};

    pData.forEach(p => {

        var node = {
            id: p.PersonID,
            name: p.FirstName_AR || "",
            title: p.FullName_AR || "",
            gender: p.Gender === 'انثى' ? 'female' : 'male',
            // تم إزالة الصور
            pids: []
        };

        nodes.push(node);
        nodeMap[p.PersonID] = node;
    });

    if (rData) {
        rData.forEach(r => {

            var parent = nodeMap[r.PersonID_1];
            var child = nodeMap[r.PersonID_2];
            var type = (r.RelationType || "").trim();

            if (!parent || !child) return;

            if (type === 'اب' && !child.fid) child.fid = r.PersonID_1;
            else if (type === 'ام' && !child.mid) child.mid = r.PersonID_1;
            else if (type === 'زوج') {

                if (!child.pids.includes(r.PersonID_1))
                    child.pids.push(r.PersonID_1);

                if (!parent.pids.includes(r.PersonID_2))
                    parent.pids.push(r.PersonID_2);
            }
        });
    }



    familyChart = new FamilyTree(document.getElementById("tree"), {
        template: "hugo",
        enableSearch: true,
	scaleInitial: 0.7,
        lazyLoading: true,
        nodeBinding: {
            field_0: "name",
            field_1: "title",
	    // مهم جداً لإلغاء أي نافذة منبثقة افتراضية
  	   // clickEvent: null,
	editForm: false,
        },
        nodes: nodes,
        nodeMenu: {
            pdf: false,
            svg: false,
            png: false
        },
        nodeClick: function(sender, args) {},
        nodeMenuButton: false,
        textFontSize: "16px" // تكبير الخط قليلاً
    });

    // ============================
    // نقرة واحدة → نافذة المعلومات الصغيرة
    // ============================
// ============================
// نقرة واحدة → نافذة المعلومات الصغيرة
// ============================
familyChart.on("click", function(sender, args) {
    selectedPersonId = args.node.id;
    
    // الحصول على بيانات الشخص من المصفوفة الشاملة
    var p = allPersons.find(x => x.PersonID == selectedPersonId);
    if (!p) return;

    // الحصول على بيانات النود (الذي يحتوي على fid و mid)
    var nodeData = args.node;

    // البحث عن اسم الأب واسم الأم من مصفوفة allPersons بناءً على المعرفات الموجودة في النود
    var fatherName = "غير محدد";
    var motherName = "غير محدد";

    if (nodeData.fid) {
        var fatherObj = allPersons.find(x => x.PersonID == nodeData.fid);
        if (fatherObj) fatherName = fatherObj.FullName_AR || fatherObj.FirstName_AR;
    }

    if (nodeData.mid) {
        var motherObj = allPersons.find(x => x.PersonID == nodeData.mid);
        if (motherObj) motherName = motherObj.FullName_AR || motherObj.FirstName_AR;
    }

    // تحديث محتوى النافذة المنبثقة الصغيرة
    var infoContent = document.getElementById("infoContent");
    infoContent.innerHTML = `
        <div style="text-align:right; border-bottom:1px solid #eee; padding-bottom:5px; margin-bottom:5px;">
            <strong style="color:#007bff;">تفاصيل الشخص</strong>
        </div>
        <b>الاسم: </b>${p.FirstName_AR}<br>
        <b>الاسم الكامل: </b>${p.FullName_AR}<br>
        <b>الجنس: </b>${p.Gender}<br>
        <hr>
        <b>الأب: </b><span style="color:#28a745;">${fatherName}</span><br>
        <b>الأم: </b><span style="color:#e83e8c;">${motherName}</span><br>
    `;
    
    // إظهار النافذة
    document.getElementById("infoPopup").style.display = "block";

    // ملء الفورم الجانبي للتعديل تلقائياً
    document.getElementById("personId").value = p.PersonID;
    document.getElementById("firstName").value = p.FirstName_AR;
    document.getElementById("fullName").value = p.FullName_AR;
    document.getElementById("gender").value = p.Gender;
});

    // ============================
    // دبل كليك → تركيز على النود وفروعه + تمرير للوسط
    // ============================
    familyChart.on("dblclick", function(sender, args) {
        selectedPersonId = args.node.id;
        familyChart.focusNode(args.node.id, true);

        // التمرير لتوسيط النود
        setTimeout(() => {
            const treeDiv = document.getElementById("tree");
            const nodeElement = treeDiv.querySelector(`[data-id='${args.node.id}']`);
            if (nodeElement) {
                const rect = nodeElement.getBoundingClientRect();
                const offsetX = rect.left + rect.width / 2 - window.innerWidth / 2;
                const offsetY = rect.top + rect.height / 2 - window.innerHeight / 2;
                window.scrollBy({ top: offsetY, left: offsetX, behavior: "smooth" });
            }
        }, 300);
    });
}

// ============================
// القوائم
// ============================
async function loadDropdowns() {
    var father = document.getElementById("father");
    var mother = document.getElementById("mother");
    var spouse = document.getElementById("spouse");

    father.innerHTML = "<option value=''>الأب</option>";
    mother.innerHTML = "<option value=''>الأم</option>";
    spouse.innerHTML = "<option value=''>الزوج/الزوجة</option>";

    allPersons.forEach(p => {
        var option = `<option value="${p.PersonID}">${p.FullName_AR}</option>`;
        if (p.Gender === 'ذكر') father.innerHTML += option;
        if (p.Gender === 'انثى') mother.innerHTML += option;
        spouse.innerHTML += option;
    });
}

// ============================
// وضع النظام
// ============================
function setMode(mode) {
    currentMode = mode;
    if (mode === "add") resetForm();
    if (mode === "edit" && !selectedPersonId) alert("اختر شخص أولاً");
}

// ============================
// إضافة ذكية
// ============================
function prepareAddMode() {
    var type = document.getElementById("addType").value;
    if (!type || !selectedPersonId) return;

    resetForm();
    if (type === "child") document.getElementById("father").value = selectedPersonId;

    if (type === "spouse") {
        var selected = allPersons.find(p => p.PersonID == selectedPersonId);
        document.getElementById("spouse").value = selectedPersonId;
        document.getElementById("gender").value =
            selected.Gender === "ذكر" ? "انثى" : "ذكر";
    }
}

// ============================
// حفظ
// ============================
async function savePerson() {
    var id = document.getElementById("personId").value;
    var firstName = document.getElementById("firstName").value.trim();
    var fullName = document.getElementById("fullName").value.trim();
    var gender = document.getElementById("gender").value;

    var father = document.getElementById("father").value;
    var mother = document.getElementById("mother").value;
    var spouse = document.getElementById("spouse").value;

    if (!firstName || !gender) {
        alert("الاسم والجنس مطلوب");
        return;
    }

    var newId;

    if (currentMode === "edit" && id) {
        await _supabase.from('Persons')
            .update({ FirstName_AR: firstName, FullName_AR: fullName, Gender: gender })
            .eq('PersonID', id);
        newId = id;
    } else {
        const { data } = await _supabase.from('Persons')
            .insert([{ FirstName_AR: firstName, FullName_AR: fullName, Gender: gender }])
            .select();
        newId = data[0].PersonID;
    }

    // العلاقات
    if (father)
        await _supabase.from('Relationships').insert({ PersonID_1: father, PersonID_2: newId, RelationType: 'اب' });

    if (mother)
        await _supabase.from('Relationships').insert({ PersonID_1: mother, PersonID_2: newId, RelationType: 'ام' });

    if (spouse && spouse != newId) {
        await _supabase.from('Relationships').insert({ PersonID_1: newId, PersonID_2: spouse, RelationType: 'زوج' });
        await _supabase.from('Relationships').insert({ PersonID_1: spouse, PersonID_2: newId, RelationType: 'زوج' });
    }

    alert("تم الحفظ ✅");
    resetForm();
    loadAll();
}

// ============================
// حذف
// ============================
async function deletePerson() {
    var id = document.getElementById("personId").value;
    if (!id) return;
    if (!confirm("هل تريد الحذف؟")) return;

    await _supabase.from('Persons').delete().eq('PersonID', id);
    await _supabase.from('Relationships').delete().or(`PersonID_1.eq.${id},PersonID_2.eq.${id}`);

    resetForm();
    loadAll();
}

// ============================
// إعادة تعيين
// ============================
function resetForm() {
    document.getElementById("personId").value = "";
    document.getElementById("firstName").value = "";
    document.getElementById("fullName").value = "";
    document.getElementById("gender").value = "";
}

// ============================
// تشغيل
// ============================
window.onload = loadAll;