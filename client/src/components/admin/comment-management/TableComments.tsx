"use client";

import { formatDate } from "@/lib/utils";
import { Button, message, Popconfirm, Table } from "antd";
import MarkUserCommentAsSpam from "./MarkUserCommentAsSpam";
import { deleteCommentAsAdmin } from "@/lib/actions/admin";
import { useState } from "react";
import { socket } from "@/lib/socket";

const TableComments = ({
  data,
  onChanged,
}: {
  data: any[];
  onChanged: () => void | Promise<void>;
}) => {
  const [deletingId, setDeletingId] = useState("");

  const dataSource = data?.map((comment: any) => {
    return {
      key: comment?.id,
      id: comment?.id,
      slug: comment?.comic_slug,
      username: comment?.name,
      comicName: comment?.comic_name,
      userId: comment?.user_id,
      content: comment?.content,
      isDeleted: comment?.is_deleted ? "Đã xóa" : "Chưa xóa",
      isSpam: comment?.is_spam,
      createdAt: formatDate(comment?.created_at),
    };
  });

  const columns = [
    {
      title: "Id",
      dataIndex: "id",
      key: "id",
    },
    {
      title: "Người bình luận",
      dataIndex: "username",
      key: "username",
    },
    {
      title: "Tên truyện",
      dataIndex: "comicName",
      key: "comicName",
    },
    {
      title: "Slug",
      dataIndex: "slug",
      key: "slug",
    },
    {
      title: "Nội dung",
      dataIndex: "content",
      key: "content",
    },
    {
      title: "Tình trạng",
      dataIndex: "isDeleted",
      key: "isDeleted",
    },
    {
      title: "Spam",
      dataIndex: "isSpam",
      key: "isSpam",
      render: (_: any, record: any) => <MarkUserCommentAsSpam data={record} />,
    },
    {
      title: "Thời gian tạo",
      dataIndex: "createdAt",
      key: "createdAt",
    },
    {
      title: "Hành động",
      key: "action",
      render: (_: any, record: any) => (
        <Popconfirm
          title="Xóa bình luận này?"
          description="Bình luận sẽ bị ẩn khỏi trang truyện."
          okText="Xóa"
          cancelText="Hủy"
          onConfirm={() => handleDelete(record)}
        >
          <Button
            danger
            loading={deletingId === record?.id}
            disabled={record?.isDeleted === "Đã xóa"}
          >
            Xóa
          </Button>
        </Popconfirm>
      ),
    },
  ];

  const handleDelete = async (record: any) => {
    setDeletingId(record.id);
    const response = await deleteCommentAsAdmin(record.id);
    setDeletingId("");

    if (response?.status !== "success") {
      message.error(response?.message || "Không thể xóa bình luận.");
      return;
    }

    message.success(response.message);
    await onChanged();
    socket.emit("delete-comment", { slug: record.slug });
  };

  return (
    <Table
      scroll={{ x: 500 }}
      bordered
      dataSource={dataSource}
      columns={columns}
    />
  );
};

export default TableComments;
