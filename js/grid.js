// ====================== CONFIG ======================
const year = 2026;
const months = [
  "Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"
];
const dayNames = ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];

// ====================== HOLIDAYS ======================
function formatDate(y, m, d){
  return `${y}-${String(m+1).padStart(2,"0")}-${String(d).padStart(2,"0")}`;
}

function nthWeekday(year, month, weekday, nth){
  const first = new Date(year, month, 1);
  const offset = (weekday - first.getDay() + 7) % 7;
  return new Date(year, month, 1 + offset + (nth-1)*7);
}

function lastWeekday(year, month, weekday){
  const last = new Date(year, month+1, 0);
  const offset = (last.getDay() - weekday + 7) % 7;
  return new Date(year, month+1, 0 - offset);
}

function getHolidays(year){
  const h = {};
  // Fixed-date
  h[formatDate(year,0,1)] = "New Year's Day";
  h[formatDate(year,5,19)] = "Juneteenth";
  h[formatDate(year,6,4)] = "Independence Day";
  h[formatDate(year,10,11)] = "Veterans Day";
  h[formatDate(year,11,25)] = "Christmas Day";

  // Rule-based
  h[formatDate(year,0,nthWeekday(year,0,1,3).getDate())] = "MLK Jr. Day";
  h[formatDate(year,4,lastWeekday(year,4,1).getDate())] = "Memorial Day";
  h[formatDate(year,8,nthWeekday(year,8,1,1).getDate())] = "Labor Day";
  h[formatDate(year,10,nthWeekday(year,10,4,4).getDate())] = "Thanksgiving Day";
  return h;
}

// ====================== BUILD MONTH GRIDS ======================
function buildMonth(monthId, monthIndex){
  const monthGrid = document.getElementById(`${monthId}-grid`);
  monthGrid.innerHTML="";

  // Headers Mon-Sun
  dayNames.forEach(name=>{
    const header = document.createElement("div");
    header.className="day-name";
    header.textContent=name;
    monthGrid.appendChild(header);
  });

  const holidays = getHolidays(year);
  const firstDay = new Date(year,monthIndex,1);
  const lastDay = new Date(year,monthIndex+1,0);
  const totalDays = lastDay.getDate();
  const startDay = (firstDay.getDay()+6)%7; // Mon-start

  // Empty leading cells
  for(let i=0;i<startDay;i++){
    const empty = document.createElement("div");
    empty.className="day empty";
    monthGrid.appendChild(empty);
  }

  // Days
  for(let d=1; d<=totalDays; d++){
    const cell = document.createElement("div");
    cell.className="day";
    cell.innerHTML=`<span>${d}</span><textarea placeholder=""></textarea>`;

    const key = formatDate(year, monthIndex, d);
    if(holidays[key]){
      cell.classList.add("holiday");
      cell.innerHTML += `<div class="holiday-label">${holidays[key]}</div>`;
    }

    monthGrid.appendChild(cell);
  }

  // Trailing empty cells
  const used = startDay + totalDays;
  const remaining = (7-(used%7))%7;
  for(let i=0;i<remaining;i++){
    const empty = document.createElement("div");
    empty.className="day empty";
    monthGrid.appendChild(empty);
  }

  // Make days droppable for stickers
  enableStickerDrop();
}

// ====================== EVENTS & TO-DO ======================
let events = {};

function addEvent(monthId){
  const title = document.getElementById(`${monthId}-event-input`).value;
  const date = document.getElementById(`${monthId}-event-date`).value;
  if(!title || !date) return alert("Add title and date");
  if(!events[monthId]) events[monthId]=[];
  events[monthId].push({title,date});
  renderEvents(monthId);
}

function renderEvents(monthId){
  const container = document.getElementById(`${monthId}-events`);
  container.innerHTML="";
  (events[monthId]||[]).forEach((e,i)=>{
    const div = document.createElement("div");
    div.className="event-entry";
    div.innerHTML=`<input type="checkbox"> ${e.date} - ${e.title} <button onclick="deleteEvent('${monthId}',${i})" style="background:#6f4f1d;color:white;">Erase</button>`;
    container.appendChild(div);
  });
}

function deleteEvent(monthId,index){
  events[monthId].splice(index,1);
  renderEvents(monthId);
}

function exportEvents(monthId){
  const icsLines = ["BEGIN:VCALENDAR","VERSION:2.0"];
  (events[monthId]||[]).forEach(e=>{
    icsLines.push("BEGIN:VEVENT");
    icsLines.push(`DTSTART;VALUE=DATE:${e.date.replaceAll('-','')}`);
    icsLines.push(`DTEND;VALUE=DATE:${e.date.replaceAll('-','')}`);
    icsLines.push(`SUMMARY:${e.title}`);
    icsLines.push("END:VEVENT");
  });
  icsLines.push("END:VCALENDAR");
  const blob = new Blob([icsLines.join("\r\n")],{type:"text/calendar"});
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `${monthId}-events.ics`;
  link.click();
}

// To-Do List
function addTodo(){
  const val = document.getElementById("todo-input").value;
  if(!val) return;
  const container = document.getElementById("todo-list");
  const div = document.createElement("div");
  div.innerHTML=`<input type="checkbox"> ${val} <button onclick="deleteTodo(this)" style="background:#6f4f1d;color:white;">Erase</button>`;
  container.appendChild(div);
  document.getElementById("todo-input").value="";
}

function deleteTodo(btn){
  btn.parentElement.remove();
}

// ====================== STICKERS ======================
const palette = document.getElementById("sticker-palette");

function enableStickerDrop(){
  const dayCells = document.querySelectorAll('.month-grid .day');
  dayCells.forEach(day=>{
    day.addEventListener("dragover", e=>e.preventDefault());
    day.addEventListener("drop", e=>{
      e.preventDefault();
      const color = e.dataTransfer.getData("text/plain");
      const newSticker = document.createElement("div");
      newSticker.className="sticker";
      newSticker.style.background=color;

      // Click to delete & return to palette
      newSticker.addEventListener("click", ()=>{
        day.removeChild(newSticker);
        const returnSticker = document.createElement("div");
        returnSticker.className="sticker";
        returnSticker.style.background=color;
        returnSticker.setAttribute("draggable","true");
        palette.appendChild(returnSticker);
        attachDrag(returnSticker);
      });

      day.appendChild(newSticker);
    });
  });
}

// Make stickers in palette draggable
function attachDrag(sticker){
  sticker.addEventListener("dragstart", e=>{
    e.dataTransfer.setData("text/plain", sticker.style.background);
  });
}

// Initialize palette stickers
document.querySelectorAll(".sticker").forEach(s=>attachDrag(s));

// ====================== INITIALIZE ALL MONTHS ======================
months.forEach((m,i)=>{
  if(document.getElementById(`${m}-grid`)) buildMonth(m,i);
});


