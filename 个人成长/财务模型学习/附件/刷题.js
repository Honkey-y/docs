"use strict";

const get = (id) => document.getElementById(id);
const set = (id, value) => { get(id).textContent = value; };
const show = (id, visible) => { get(id).hidden = !visible; };
const topicSelect = get("topic");
const modeSelect = get("mode");
const storageKey = "deepfos-financial-model-quiz-v1";
let progress = {};
let canSave = true;
let queue = [];
let cursor = 0;

try {
  const saved = localStorage.getItem(storageKey);
  if (saved) progress = JSON.parse(saved);
} catch {
  canSave = false;
  set("storage-note", "当前浏览器无法保存刷题进度。页面打开期间可以继续做题。");
}

function saveAnswer(status) {
  const question = queue[cursor];
  progress[question.id] = status;
  if (canSave) {
    try {
      localStorage.setItem(storageKey, JSON.stringify(progress));
    } catch {
      canSave = false;
      set("storage-note", "当前浏览器无法保存刷题进度。页面打开期间可以继续做题。");
    }
  }
  renderProgress();
}

function scopedQuestions() {
  return topicSelect.value === "all"
    ? questionBank
    : questionBank.filter((question) => question.topic === topicSelect.value);
}

function renderProgress() {
  const scope = scopedQuestions();
  const mastered = scope.filter((question) => progress[question.id] === "mastered").length;
  const review = scope.filter((question) => progress[question.id] === "review").length;
  get("progress").max = scope.length;
  get("progress").value = mastered;
  set("progress-summary", `掌握 ${mastered}/${scope.length} 题 · 错题 ${review} 题`);
}

function startRound(focusQuestion = true) {
  const mode = modeSelect.value;
  queue = scopedQuestions().filter((question) => {
    if (mode === "review") return progress[question.id] === "review";
    if (mode === "unmastered") return progress[question.id] !== "mastered";
    return true;
  });
  cursor = 0;
  renderProgress();
  renderQuestion(focusQuestion);
}

function renderQuestion(focusQuestion = true) {
  const question = queue[cursor];
  for (const id of ["snippet-box", "choices", "written", "solution", "unsure", "skip-question",
    "needs-review", "mastered", "next-question", "more-questions"]) show(id, false);
  set("quiz-announcement", "");
  get("choices").replaceChildren();
  get("draft").value = "";
  get("draft").readOnly = false;
  get("reveal").disabled = false;

  if (!question) {
    const mode = modeSelect.value;
    const ended = queue.length > 0;
    set("question-topic", topicSelect.selectedOptions[0].textContent);
    set("question-position", ended ? `本轮共 ${queue.length} 题` : "");
    set("question", ended ? "本轮已结束" : mode === "review" ? "当前专题没有错题" : "当前专题已全部掌握");
    show("more-questions", true);
    if (ended && mode !== "all") {
      set("next-question", "再刷当前范围");
      show("next-question", true);
    }
  } else {
    const topic = [...topicSelect.options].find((option) => option.value === question.topic);
    set("question-topic", `${topic.textContent} · 第 ${question.lesson} 课 · ${question.choices ? "单选题" : "动手题"}`);
    set("question-position", `${cursor + 1} / ${queue.length}`);
    set("question", question.prompt);
    show("skip-question", true);
    show("unsure", true);
    if (question.snippet) {
      set("snippet", question.snippet);
      show("snippet-box", true);
    }
    if (question.choices) {
      question.choices.forEach((choice, index) => {
        const option = document.createElement("button");
        option.type = "button";
        option.textContent = choice;
        option.addEventListener("click", () => settleChoice(index));
        get("choices").append(option);
      });
      show("choices", true);
    } else {
      show("written", true);
    }
  }
  if (focusQuestion) get("question").focus();
}

function renderSolution(title, needsReview) {
  const question = queue[cursor];
  set("result", title);
  set("explanation", question.explanation);
  get("solution").dataset.result = needsReview ? "review" : "mastered";
  const items = (question.sources ?? []).map((key) => {
    const [repo, path] = sourceLocations[key];
    const item = document.createElement("li");
    const link = createSourceLink(key);
    const details = document.createElement("p");
    details.className = "control-note source-path";
    details.textContent = `${repo}/${path}`;
    item.append(link, details);
    return item;
  });
  get("source-list").replaceChildren(...items);
  show("sources", items.length > 0);
  show("solution", true);
  show("unsure", false);
  show("skip-question", false);
  get("result").focus();
}

function showNext() {
  set("next-question", cursor + 1 === queue.length ? "结束本轮" : "下一题");
  show("next-question", true);
}

function settleChoice(picked) {
  const question = queue[cursor];
  const correct = picked === question.correct;
  saveAnswer(correct ? "mastered" : "review");
  for (const [index, option] of [...get("choices").children].entries()) {
    option.disabled = true;
    if (index === question.correct) {
      option.dataset.mark = "correct";
      option.textContent += "（正确选项）";
    } else if (index === picked) {
      option.dataset.mark = "wrong";
      option.textContent += "（你的选择）";
    }
  }
  renderSolution(correct ? "答对了" : picked === null ? "已加入错题" : "答错了，已加入错题", !correct);
  showNext();
}

function selfGrade(status) {
  saveAnswer(status);
  show("needs-review", false);
  show("mastered", false);
  set("result", status === "mastered" ? "已标为掌握" : "已加入错题");
  get("solution").dataset.result = status;
  showNext();
  get("next-question").focus();
  set("quiz-announcement", get("result").textContent);
}

get("reveal").addEventListener("click", () => {
  get("draft").readOnly = true;
  get("reveal").disabled = true;
  renderSolution("参考解", false);
  show("needs-review", true);
  show("mastered", true);
});
get("unsure").addEventListener("click", () => {
  if (queue[cursor].choices) {
    settleChoice(null);
  } else {
    get("draft").readOnly = true;
    get("reveal").disabled = true;
    saveAnswer("review");
    renderSolution("已加入错题", true);
    showNext();
  }
});
get("needs-review").addEventListener("click", () => selfGrade("review"));
get("mastered").addEventListener("click", () => selfGrade("mastered"));

function nextQuestion() {
  if (!queue[cursor]) {
    startRound();
    return;
  }
  cursor += 1;
  renderQuestion();
}
get("next-question").addEventListener("click", nextQuestion);
get("skip-question").addEventListener("click", nextQuestion);
get("more-questions").addEventListener("click", () => {
  modeSelect.value = "all";
  startRound();
});

for (const selector of [topicSelect, modeSelect]) {
  selector.addEventListener("change", () => {
    startRound(false);
    set("quiz-announcement", `本轮有 ${queue.length} 题。`);
  });
}

const requestedTopic = new URLSearchParams(location.search).get("topic");
if ([...topicSelect.options].some((option) => option.value === requestedTopic)) topicSelect.value = requestedTopic;
startRound(false);
