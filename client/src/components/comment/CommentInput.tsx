"use client";

import { socket } from "@/lib/socket";
import {
  createComment,
  getComments,
} from "@/store/asyncThunk/commentAsyncThunk";
import { AppDispatch, RootState } from "@/store/store";
import { useSession } from "next-auth/react";
import { useParams, usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Button, Input, message } from "antd";
import { setIsScroll } from "@/store/slices/commentSlice";

const { TextArea } = Input;

interface CommentInputProps {
  parentCommentId?: string;
  replyToName?: string;
  onCreated?: () => void;
}

const CommentInput = ({
  parentCommentId,
  replyToName,
  onCreated,
}: CommentInputProps) => {
  const [value, setValue] = useState("");
  const dispatch: AppDispatch = useDispatch();
  const params = useParams();
  const pathname = usePathname();
  const router = useRouter();
  const { data: sesstion } = useSession();
  const [loading, setLoading] = useState(false);
  const { sort, currentPage } = useSelector(
    (state: RootState) => state.comment
  );
  const { item } = useSelector((state: RootState) => state.comic.imagesComic);
  const { items } = useSelector((state: RootState) => state.comic.comicInfo);

  const handleCreateComment = async () => {
    if (!sesstion?.user) {
      message.info("Bạn cần đăng nhập để bình luận nhé!");
      return;
    }

    if (value.trim() === "") {
      message.info("Bạn muốn bình luận gì thì viết đi nào!");
      return;
    }

    const chapterName = pathname.startsWith("/thong-tin-truyen")
      ? ""
      : item?.chapter_name;

    setLoading(true);
    const response: any = await dispatch(
      createComment({
        userId: sesstion?.user?.id as string,
        content: value,
        comicSlug: params.slug as string,
        comicName: items?.name,
        chapter: chapterName,
        parentCommentId,
      })
    );
    setLoading(false);

    if (response.payload?.status === "success") {
      message.success(
        parentCommentId
          ? "Đã gửi câu trả lời!"
          : "Ting! Bình luận của bạn đã cập bến an toàn 😎"
      );
      setValue("");

      if (!parentCommentId) {
        router.replace(window.location.pathname);
      }

      dispatch(setIsScroll(true));

      dispatch(
        getComments({
          comicSlug: params.slug as string,
          limit: 10,
          page: parentCommentId ? (currentPage as string) : "1",
          sort: sort as "asc" | "desc",
        })
      );

      socket.emit("new-comment", {
        slug: params?.slug,
      });
      onCreated?.();
    } else {
      message.error("Có lỗi xảy ra! Vui lòng thử lại sau  🥺");
    }
  };

  return (
    <>
      <TextArea
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder={
          replyToName
            ? `Trả lời ${replyToName}...`
            : "Bạn đang suy nghĩ gì thế ..."
        }
        autoSize={{ minRows: parentCommentId ? 2 : 3, maxRows: 5 }}
      />
      <Button
        onClick={handleCreateComment}
        loading={loading}
        color="cyan"
        variant="solid"
        style={{ display: "flex", margin: "12px 0 0 auto" }}
      >
        {parentCommentId ? "Gửi trả lời" : "Bình luận"}
      </Button>
    </>
  );
};

export default CommentInput;
