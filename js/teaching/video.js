import { parseSubtitles } from "../domain/subtitles.js";
import {
  $,
  $$,
  esc,
  heading,
  field,
  textarea,
  select,
  topicChoices,
  options,
  empty,
  toast,
  showModal,
  confirmAction,
  badge,
  searchable,
} from "../ui.js";
import { mediaUrl, validateVideo, youtubeVideoId } from "../domain/video.js";
import {
  mountVideoPlayer,
  transcriptMarkup,
} from "../components/video-player.js";
export function teacherVideos({ api, user, refresh, cleanup }) {
  const root = $("#content");
  let preview;
  root.innerHTML =
    heading(
      "Dựng bài học qua video",
      "Chuẩn bị video, transcript song ngữ theo mốc và câu hỏi trước khi công bố.",
      '<button class="btn primary" id="create-video">+ Tạo bài video</button>',
    ) +
    `<div class="tabs"><a href="?tab=quizzes">Quiz</a><a href="?tab=listeningLessons">Bài nghe</a><a class="active" href="?tab=videoLessons">Video</a></div><div class="toolbar"><input id="teacher-video-search" aria-label="Tìm video" placeholder="Tìm video…"><select id="teacher-video-status" aria-label="Lọc trạng thái"><option value="">Mọi trạng thái</option>${options(
      [
        { id: "active", name: "Đã công bố" },
        { id: "draft", name: "Bản nháp" },
        { id: "archived", name: "Lưu trữ" },
      ],
    )}</select></div><section class="card table-wrap" id="teacher-video-list"></section>`;
  function list() {
    const rows = api
      .snapshot()
      .videoLessons.filter(
        (l) =>
          l.ownerId === user.id &&
          searchable(l.title).includes(searchable($("#teacher-video-search").value)) &&
          (!$("#teacher-video-status").value ||
            l.status === $("#teacher-video-status").value),
      );
    $("#teacher-video-list").innerHTML = rows.length
      ? `<table><thead><tr><th>Bài video</th><th>Cấp độ</th><th>Nội dung</th><th>Trạng thái</th><th>Thao tác</th></tr></thead><tbody>${rows.map((l) => `<tr><td><strong>${esc(l.title)}</strong></td><td>${esc(l.level)}</td><td>${l.segments.length} câu · ${l.questions.length} bài tập</td><td>${badge(l.status)}</td><td><div class="row"><button class="btn sm" data-edit-video="${l.id}">Sửa / Xem trước</button><button class="btn sm" data-status-video="${l.id}">${l.status === "archived" ? "Chuyển bản nháp" : "Lưu trữ"}</button><button class="btn sm danger" data-delete-video="${l.id}">Xóa</button></div></td></tr>`).join("")}</tbody></table>`
      : empty("Chưa có video phù hợp", "Tạo bài mới hoặc đổi bộ lọc.");
    $$("[data-edit-video]", root).forEach(
      (b) =>
        (b.onclick = () =>
          edit(rows.find((l) => l.id === Number(b.dataset.editVideo)))),
    );
    $$("[data-status-video]", root).forEach(
      (b) =>
        (b.onclick = () => {
          const row = rows.find((l) => l.id === Number(b.dataset.statusVideo));
          confirmAction(
            "Đổi trạng thái video?",
            row.status === "archived"
              ? "Bài sẽ trở về bản nháp, chưa hiển thị cho sinh viên."
              : "Video sẽ ẩn khỏi bài học mới; tiến độ đã lưu vẫn được giữ.",
            async () => {
              await api.transaction((db, put) => {
                const current = db.videoLessons.find((l) => l.id === row.id);
                if (current?.ownerId !== user.id)
                  throw Error("Không có quyền sửa bài này.");
                put("videoLessons", {
                  id: row.id,
                  status: row.status === "archived" ? "draft" : "archived",
                });
              });
              toast("Đã cập nhật video.");
              list();
            },
          );
        }),
    );
    $$("[data-delete-video]", root).forEach(
      (b) =>
        (b.onclick = () =>
          confirmAction(
            "Xóa bài video?",
            "Bài đã có tiến độ không thể xóa; hãy lưu trữ để giữ lịch sử.",
            async () => {
              const row = api
                .snapshot()
                .videoLessons.find(
                  (l) => l.id === Number(b.dataset.deleteVideo),
                );
              if (row?.ownerId !== user.id) throw Error("Không có quyền xóa.");
              await api.remove("videoLessons", row.id);
              list();
              toast("Đã xóa video.");
            },
          )),
    );
  }
  function edit(row = {}) {
    const db = api.snapshot();
    showModal(
      row.id ? "Chỉnh sửa bài video" : "Tạo bài video",
      field(
        "title",
        "Tên bài video",
        row.title || "",
        "text",
        'required maxlength="120"',
      ) +
        textarea(
          "description",
          "Mục tiêu bài học",
          row.description || "",
          'maxlength="500"',
        ) +
        `<div class="grid two">${select("level", "Cấp độ", ["A2", "B1", "B2", "C1"], row.level || "A2")}${select(
          "topicId",
          "Chủ đề",
          topicChoices(db.topics, row.topicId),
          row.topicId,
          "required",
        )}${select(
          "status",
          "Trạng thái",
          [
            { id: "draft", name: "Bản nháp" },
            { id: "active", name: "Công bố" },
            { id: "archived", name: "Lưu trữ" },
          ],
          row.status || "draft",
        )}${field("duration_sec", "Thời lượng khai báo (giây)", row.duration_sec || 30, "number", 'required min="0.1" max="7200" step="0.001"')}</div>` +
        field("channelName", "Kênh / tác giả", row.channelName || "", "text", 'maxlength="120"') +
        field(
          "sourceUrl",
          "Liên kết YouTube hoặc MP4/WebM",
          row.sourceUrl || "assets/video/lesson-1.mp4",
          "text",
          'required maxlength="1000"',
        ) +
        field(
          "sourceCredit",
          "Nguồn / quyền sử dụng",
          row.sourceCredit || "",
          "text",
          'required maxlength="300"',
        ) +
        '<div class="row"><button type="button" class="btn" id="preview-youtube-link">Thử nhúng link YouTube</button><span id="youtube-link-state" role="status">Dán URL rồi bấm thử; chưa cần nhập transcript.</span></div><label>Nhập phụ đề SRT/VTT<input type="file" id="subtitle-file" accept=".srt,.vtt,text/vtt,text/plain"></label><p id="subtitle-status" role="status"></p><p class="note">Dán link YouTube của một video cho phép nhúng, URL HTTPS trực tiếp đến MP4/WebM hoặc đường dẫn trong assets/video/. Để công bố bài học, nhập thời lượng, transcript song ngữ theo mốc và câu hỏi. Link YouTube không tự cung cấp phụ đề cho LinguaFlow.</p><h3>Transcript theo câu</h3><div id="video-segment-editors"></div><button type="button" class="btn sm" id="add-video-segment">+ Thêm câu</button><h3 class="mt">Bài tập và giải thích</h3><div id="video-question-editors"></div><button type="button" class="btn sm" id="add-video-question">+ Thêm câu hỏi</button><hr><h3>Xem trước như sinh viên</h3><p id="video-preview-note" role="status">Nội dung câu tự cập nhật bên dưới. Bấm Xem trước video để kiểm tra toàn bộ bài học.</p><div id="video-live-transcript" class="video-transcript"></div><button type="button" class="btn" id="preview-video">Xem trước bài học</button><div id="teacher-video-preview"></div>',
      async (data, form) => {
        const value = read(form);
        await api.transaction((current, put) => {
          const old = current.videoLessons.find((l) => l.id === row.id);
          if (row.id && old?.ownerId !== user.id)
            throw Error("Bài không còn thuộc giảng viên này.");
          if (row.id && old.updatedAt !== row.updatedAt)
            throw Error(
              "Bài đã thay đổi ở tab khác. Đóng và mở lại trước khi lưu.",
            );
          put("videoLessons", {
            ...validateVideo(value, current, old?.topicId),
            id: row.id,
            ownerId: user.id,
          });
        });
        preview?.dispose();
        toast("Đã lưu bài video.");
        list();
      },
    );
    const form = $("#editor");
    $("#subtitle-file").onchange = async event => {
      const file = event.target.files[0];
      if (!file) return;
      try {
        if (file.size > 500000) throw Error("Tệp tối đa 500 KB.");
        const cues = parseSubtitles(await file.text(), Number(form.elements.duration_sec.value));
        const typed = $$("[data-en],[data-vi]", $("#video-segment-editors")).some((el) => el.value.trim());
        if (typed && !confirm("Thay các câu và bản dịch đang có bằng tệp này?")) {
          event.target.value = "";
          return;
        }
        $("#video-segment-editors").replaceChildren();
        cues.forEach(segment);
        live();
        $("#subtitle-status").textContent = "Đã nhập " + cues.length + " câu. Bổ sung bản dịch rồi kiểm tra trước khi lưu.";
      } catch (error) {
        $("#subtitle-status").textContent = error.message;
      }
      event.target.value = "";
    };
    function segment(s = {}) {
      if ($("#video-segment-editors").children.length >= 200) {
        toast("Tối đa 200 câu.");
        return;
      }
      const el = document.createElement("fieldset");
      el.dataset.videoSegment = JSON.stringify(s.id ?? crypto.randomUUID());
      el.innerHTML = `<legend>Câu transcript</legend><div class="grid two">${field("", "Bắt đầu (giây)", s.start ?? 0, "number", 'data-start required min="0" step="0.001"')}${field("", "Kết thúc (giây)", s.end ?? 5, "number", 'data-end required min="0" step="0.001"')}</div><label>Câu tiếng Anh<textarea data-en required maxlength="1500">${esc(s.text || "")}</textarea></label><label>Bản dịch tiếng Việt<textarea data-vi required maxlength="1500">${esc(s.translation || "")}</textarea></label><button class="btn sm danger" type="button" data-remove>Xóa câu</button>`;
      $("#video-segment-editors").append(el);
      $("[data-remove]", el).onclick = () => {
        el.remove();
        live();
      };
    }
    function question(q = {}) {
      if ($("#video-question-editors").children.length >= 10) {
        toast("Tối đa 10 câu hỏi.");
        return;
      }
      const el = document.createElement("fieldset");
      el.dataset.videoQuestion = "";
      el.innerHTML = `<legend>Bài tập</legend><label>Loại câu<select data-type><option value="mcq">Trắc nghiệm</option><option value="gap" ${q.type === "gap" ? "selected" : ""}>Điền từ</option></select></label><label>Câu hỏi (điền từ dùng _____)<textarea data-question required maxlength="1000">${esc(q.question || "")}</textarea></label><div data-mcq>${[0, 1, 2, 3].map((i) => `<label>Lựa chọn ${i + 1}<input data-choice maxlength="300" value="${esc(q.options?.[i] || "")}"></label>`).join("")}<label>Đáp án đúng<select data-key>${options(
        [0, 1, 2, 3].map((i) => ({ id: i, name: `Lựa chọn ${i + 1}` })),
        q.type === "mcq" ? q.answer : 0,
      )}</select></label></div><label data-gap>Từ đúng<input data-gap-answer maxlength="160" value="${esc(q.type === "gap" ? q.answer : "")}"></label><label>Giải thích<textarea data-explanation required maxlength="1500">${esc(q.explain || "")}</textarea></label><button class="btn sm danger" type="button" data-remove>Xóa bài tập</button>`;
      $("#video-question-editors").append(el);
      const type = () => {
        $("[data-mcq]", el).hidden = $("[data-type]", el).value !== "mcq";
        $("[data-gap]", el).hidden = $("[data-type]", el).value !== "gap";
      };
      $("[data-type]", el).onchange = type;
      type();
      $("[data-remove]", el).onclick = () => el.remove();
    }
    function read(form) {
      const data = Object.fromEntries(new FormData(form));
      return {
        ...data,
        duration_sec: Number(data.duration_sec),
        segments: $$("[data-video-segment]", form).map((el) => ({
          id: JSON.parse(el.dataset.videoSegment),
          start: Number($("[data-start]", el).value),
          end: Number($("[data-end]", el).value),
          text: $("[data-en]", el).value.trim(),
          translation: $("[data-vi]", el).value.trim(),
        })),
        questions: $$("[data-video-question]", form).map((el, i) => ({
          id: i + 1,
          type: $("[data-type]", el).value,
          question: $("[data-question]", el).value.trim(),
          options: $$("[data-choice]", el).map((input) => input.value.trim()),
          answer:
            $("[data-type]", el).value === "mcq"
              ? Number($("[data-key]", el).value)
              : $("[data-gap-answer]", el).value.trim(),
          explain: $("[data-explanation]", el).value.trim(),
        })),
      };
    }
    function live() {
      const value = read(form);
      $("#video-live-transcript").innerHTML = transcriptMarkup(value);
    }
    (row.segments || [{}]).forEach(segment);
    (row.questions || [{}]).forEach(question);
    $("#add-video-segment").onclick = () => {
      segment();
      live();
    };
    $("#add-video-question").onclick = () => question();
    form.addEventListener("input", live);
    live();
    // Thử riêng phần nhúng để giảng viên xác nhận link trước khi soạn transcript.
    $("#preview-youtube-link").onclick = () => {
      try {
        const sourceUrl = mediaUrl(form.elements.sourceUrl.value);
        if (!youtubeVideoId(sourceUrl))
          throw Error("Hãy dán link YouTube HTTPS hợp lệ để thử nhúng.");
        preview?.dispose();
        preview = mountVideoPlayer($("#teacher-video-preview"), {
          title: form.elements.title.value.trim() || "Xem thử YouTube",
          sourceUrl,
          duration_sec: 0,
          segments: [],
        });
        $("#youtube-link-state").textContent =
          "Đã nhận link. Kiểm tra video phát được trong khung bên dưới; chưa lưu bài học.";
      } catch (error) {
        preview?.dispose();
        preview = undefined;
        $("#teacher-video-preview").replaceChildren();
        $("#youtube-link-state").textContent = error.message;
      }
    };
    // Danh sách câu được vẽ lại sau mỗi lần gõ nên bắt sự kiện ở khung ngoài.
    $("#video-live-transcript").onclick = (event) => {
      const button = event.target.closest("[data-seek]");
      if (button) preview?.seek(Number(button.dataset.seek));
    };
    $("#preview-video").onclick = () => {
      try {
        const value = validateVideo(read(form), api.snapshot(), row.topicId);
        preview?.dispose();
        preview = mountVideoPlayer($("#teacher-video-preview"), value);
        $("#video-preview-note").textContent =
          "Đang xem trước nguồn hiện tại. Chưa lưu hoặc công bố.";

      } catch (e) {
        $("#video-preview-note").textContent = e.message;
      }
    };
    $("#modal").addEventListener("close", () => preview?.dispose(), {
      once: true,
    });
  }
  $("#create-video").onclick = () => edit();
  $("#teacher-video-search").oninput = list;
  $("#teacher-video-status").onchange = list;
  cleanup(() => preview?.dispose());
  list();
}
