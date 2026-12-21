import { tasks } from "./tasks.js";

function updateView() {
  const curNode = currentState.currentNode;
  const selectedNode = curNode.children[currentState.selectedIndex];

  const leftCol = document.getElementById("parent_col");
  const currentCol = document.getElementById("current_col");
  const rightCol = document.getElementById("children_col");
  const selectedPath = document.getElementById("selected_path");

  // Update columns
  const leftEntries = curNode.parent?.children ?? [];
  updateCol(leftCol, leftEntries);

  const curEntries = curNode.children;
  // Empty directory selected
  if (curEntries.length == 0) {
    updateCol(currentCol, [{ name: "empty", type: "empty-directory-child" }]);
    updateCol(rightCol, []);
    selectedPath.textContent = getPath(curNode, "/");
    return;
  }
  updateCol(currentCol, curEntries);

  let rightEntries = null;
  if (selectedNode.type == "file")
    rightEntries = [{ name: "need add content" }];
  else if (selectedNode.children.length == 0)
    rightEntries = [{ name: "empty", type: "empty-directory-child" }];
  else rightEntries = selectedNode.children;
  updateCol(rightCol, rightEntries);

  selectedPath.textContent = getPath(selectedNode);

  // Highlite selected path
  const currentUl = currentCol.children[0];
  const selectedLiCur = Array.from(currentUl.children).find(
    (li) => li.textContent == selectedNode.name,
  );
  selectedLiCur.classList.add("selected");

  if (curNode.parent) {
    const leftUl = leftCol.children[0];
    const selectedLiLeft = Array.from(leftUl.children).find(
      (li) => li.textContent == curNode.name,
    );
    selectedLiLeft.classList.add("selected");
  }
}

function updateCol(col, entries) {
  const ul = document.createElement("ul");
  ul.className = "entries";

  entries.forEach((entry) => {
    const li = document.createElement("li");
    li.textContent = entry.name;
    li.className = "entry-" + entry.type;
    ul.append(li);
  });

  col.replaceChildren(ul);
}

function getPath(node, postfix = "") {
  const parent = node.parent;
  if (parent) {
    return getPath(parent, "/" + node.name + postfix);
  } else {
    return postfix;
  }
}

function linkParents(node, parent = null) {
  node.parent = parent;
  for (const child of node.children ?? []) {
    linkParents(child, node);
  }
  return node;
}

function keyHandler(event) {
  const { currentNode, selectedIndex } = currentState;
  // Navigation
  if (event.code == "KeyH" || event.code == "ArrowLeft") {
    const parent = currentNode.parent;
    if (parent) {
      currentState.currentNode = parent;
      currentState.selectedIndex = parent.children.indexOf(currentNode);
      updateView();
    }
  } else if (event.code == "KeyJ" || event.code == "ArrowDown") {
    const curEntries = currentNode.children;
    if (selectedIndex < curEntries.length - 1) {
      currentState.selectedIndex = selectedIndex + 1;
      updateView();
    }
  } else if (event.code == "KeyK" || event.code == "ArrowUp") {
    if (selectedIndex > 0) {
      currentState.selectedIndex = selectedIndex - 1;
      updateView();
    }
  } else if (
    event.code == "KeyL" ||
    event.code == "ArrowRight" ||
    event.code == "Enter"
  ) {
    // Empty directory selected
    if (currentNode.children.length == 0) {
      return;
    }

    const selectedNode = currentNode.children[selectedIndex];
    if (selectedNode.type == "file") checkAnswer();
    else if (selectedNode.children) {
      currentState.currentNode = selectedNode;
      currentState.selectedIndex = 0;
      updateView();
    }
  }
  // Task skip
  else if (event.code == "KeyN") {
    updateTask();
  }
}

function checkAnswer() {
  const selectedNode =
    currentState.currentNode.children[currentState.selectedIndex];
  const taskRightOrNotElem = document.getElementById("task_right_or_not");

  if (getPath(selectedNode) == currentTask.answer) {
    taskRightOrNotElem.textContent = "Верно";
    taskRightOrNotElem.classList.remove("wrong");
    taskRightOrNotElem.classList.add("right");
    updateTask();
  } else {
    taskRightOrNotElem.textContent = "Не тот файл";
    taskRightOrNotElem.classList.remove("right");
    taskRightOrNotElem.classList.add("wrong");
  }
}

function updateTask() {
  currentTask = tasks[Math.floor(Math.random() * tasks.length)];
  const taskPromptElem = document.getElementById("task_prompt");
  taskPromptElem.textContent = currentTask.prompt;

  const taskRightOrNotElem = document.getElementById("task_right_or_not");
  taskRightOrNotElem.textContent = "Выбери файл";
  taskRightOrNotElem.classList.remove("right");
  taskRightOrNotElem.classList.remove("wrong");
}

const response = await fetch("static/fs_game/filesystem.json");
// Global variables
const tree = linkParents(await response.json());
const currentState = {
  currentNode: tree,
  selectedIndex: 0,
};
let currentTask = null;

document.addEventListener("keydown", keyHandler);

updateView();
updateTask();
