import React, { useRef, useState } from "react";
import { Eye, FileText, Trash2, UploadCloud } from "lucide-react";
import { cn } from "utils/cn";

export const Upload = ({
  fileList,
  defaultFileList = [],
  onChange,
  beforeUpload,
  onRemove,
  onPreview,
  accept,
  multiple = false,
  maxCount,
  listType = "text",
  showUploadList = true,
  disabled = false,
  className,
  children,
}) => {
  const inputRef = useRef(null);
  const [innerList, setInnerList] = useState(defaultFileList);
  const isControlled = fileList !== undefined;
  const list = isControlled ? fileList || [] : innerList;

  const commitFiles = (nextList, changedFile) => {
    if (!isControlled) setInnerList(nextList);
    onChange?.({ file: changedFile, fileList: nextList });
  };

  const handleFiles = async (rawFiles) => {
    const incoming = Array.from(rawFiles || []);
    if (incoming.length === 0) return;

    let nextList = [...list];
    let lastItem = null;

    for (const file of incoming) {
      if (maxCount && nextList.length >= maxCount && maxCount > 1) break;
      if (typeof beforeUpload === "function") {
        const res = await beforeUpload(file, incoming);
        if (res === Upload.LIST_IGNORE) continue;
        // AntD returns false to prevent XHR upload while keeping file in fileList
      }
      const item = {
        uid: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        name: file.name,
        size: file.size,
        type: file.type,
        status: "done",
        originFileObj: file,
        url: file.type?.startsWith("image/") ? URL.createObjectURL(file) : undefined,
      };
      if (maxCount === 1) nextList = [item];
      else nextList.push(item);
      lastItem = item;
    }

    if (lastItem) commitFiles(nextList, lastItem);
    if (inputRef.current) inputRef.current.value = "";
  };

  const handleRemove = (item) => {
    if (onRemove) {
      const res = onRemove(item);
      if (res === false) return;
    }
    const nextList = list.filter((f) => f.uid !== item.uid);
    commitFiles(nextList, { ...item, status: "removed" });
  };

  const isPictureCard = listType === "picture-card";
  const showTrigger = !maxCount || list.length < maxCount;

  return (
    <div className={cn("w-full", className)}>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        disabled={disabled}
        className="hidden"
        onChange={(e) => handleFiles(e.target.files)}
      />

      {isPictureCard ? (
        <div className="flex flex-wrap gap-2.5">
          {showUploadList &&
            list.map((item) => {
              const previewUrl = item.url || item.thumbUrl;
              return (
                <div
                  key={item.uid || item.name}
                  className="group relative w-[96px] h-[96px] rounded-lg border border-solid border-[#e4e4e7] bg-[#fafafa] overflow-hidden flex items-center justify-center"
                >
                  {previewUrl ? (
                    <img
                      src={previewUrl}
                      alt={item.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <FileText className="w-6 h-6 text-[#a1a1aa]" />
                  )}
                  <div className="absolute inset-0 bg-[#09090b]/55 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                    {onPreview && (
                      <button
                        type="button"
                        onClick={() => onPreview(item)}
                        aria-label="Xem ảnh"
                        className="w-7 h-7 rounded-md bg-white/20 hover:bg-white/35 text-white border-0 inline-flex items-center justify-center cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {!disabled && (
                      <button
                        type="button"
                        onClick={() => handleRemove(item)}
                        aria-label="Xóa file"
                        className="w-7 h-7 rounded-md bg-white/20 hover:bg-[#dc2626] text-white border-0 inline-flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}

          {showTrigger && (
            <button
              type="button"
              disabled={disabled}
              onClick={() => inputRef.current?.click()}
              className="w-[96px] h-[96px] rounded-lg border border-dashed border-[#d4d4d8] bg-[#fafafa] hover:border-[#18181b] hover:bg-[#f4f4f5] text-[#52525b] flex flex-col items-center justify-center gap-1 cursor-pointer transition-colors disabled:opacity-50"
            >
              {children || (
                <>
                  <UploadCloud className="w-5 h-5" />
                  <span className="text-[11px] font-medium">Tải ảnh</span>
                </>
              )}
            </button>
          )}
        </div>
      ) : (
        <div>
          <span
            onClick={() => !disabled && inputRef.current?.click()}
            className="inline-block"
          >
            {children}
          </span>
          {showUploadList && list.length > 0 && (
            <div className="mt-2 flex flex-col gap-1.5">
              {list.map((item) => (
                <div
                  key={item.uid || item.name}
                  className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md border border-solid border-[#e4e4e7] bg-[#fafafa] text-xs text-[#09090b]"
                >
                  <span className="truncate flex items-center gap-1.5 min-w-0">
                    <FileText className="w-3.5 h-3.5 text-[#71717a] shrink-0" />
                    <span className="truncate">{item.name}</span>
                  </span>
                  {!disabled && (
                    <button
                      type="button"
                      onClick={() => handleRemove(item)}
                      className="bg-transparent border-0 p-0.5 text-[#71717a] hover:text-[#dc2626] cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

Upload.LIST_IGNORE = "__UPLOAD_LIST_IGNORE__";
Upload.Dragger = Upload;

export default Upload;
