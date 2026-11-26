"use client";

import { fetchAllComments } from "@/lib/actions/admin";
import { socket } from "@/lib/socket";
import { message, Spin } from "antd";
import { useCallback, useEffect, useState } from "react";
import TableComments from "./TableComments";

const AdminComments = () => {
  const [comments, setComments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const refreshComments = useCallback(async () => {
    setLoading(true);
    try {
      const response: any = await fetchAllComments();
      if (response?.status !== "success") {
        throw new Error(response?.message || "Không thể tải danh sách bình luận.");
      }

      setComments(response?.data?.comments ?? []);
    } catch (error) {
      message.error(
        error instanceof Error
          ? error.message
          : "Không thể tải danh sách bình luận."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshComments();
  }, [refreshComments]);

  useEffect(() => {
    const handleCommentsRefresh = (response?: { message?: string }) => {
      if (response?.message) {
        message.info(response.message);
      }
      void refreshComments();
    };

    socket.on("refresh-table-comments", handleCommentsRefresh);
    return () => {
      socket.off("refresh-table-comments", handleCommentsRefresh);
    };
  }, [refreshComments]);

  return (
    <div className="flex flex-col border border-gray-200 p-4 rounded-md gap-6">
      <h3 className="text-lg font-bold">Quản lý bình luận</h3>
      <Spin spinning={loading}>
        <TableComments data={comments} onChanged={refreshComments} />
      </Spin>
    </div>
  );
};

export default AdminComments;
