use base64::{engine::general_purpose::STANDARD, Engine};
use rusqlite::{params, Connection, OptionalExtension};
use serde_json::{json, Value};
use std::{path::Path, sync::Mutex};
type Result<T> = std::result::Result<T, String>;
pub struct Store(pub Mutex<Connection>);
fn err(e: impl std::fmt::Display) -> String {
    e.to_string()
}
pub fn open(path: &Path) -> Result<Store> {
    let db = Connection::open(path).map_err(err)?;
    let version: i64 = db
        .query_row("PRAGMA user_version", [], |r| r.get(0))
        .map_err(err)?;
    if version > 1 {
        return Err("Newer DAR database version".into());
    }
    db.execute_batch("PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; BEGIN IMMEDIATE;
 CREATE TABLE IF NOT EXISTS records(kind TEXT NOT NULL,id TEXT NOT NULL,owner TEXT NOT NULL,name TEXT NOT NULL,rev INTEGER NOT NULL,body BLOB NOT NULL,previous BLOB,PRIMARY KEY(kind,id));
 CREATE TABLE IF NOT EXISTS opened(id TEXT PRIMARY KEY,position INTEGER NOT NULL);
 CREATE INDEX IF NOT EXISTS recent ON records(kind,rev DESC);
 PRAGMA user_version=1; COMMIT;").map_err(err)?;
    Ok(Store(Mutex::new(db)))
}
pub fn handle(store: &Store, op: &str, kind: &str, id: &str, arg: Value) -> Result<Value> {
    if !matches!(kind, "designs" | "snapshots" | "models" | "images") || id.len() > 400 {
        return Err("Invalid collection".into());
    }
    let blob = kind == "models" || kind == "images";
    let mut db = store.0.lock().map_err(err)?;
    match op {
        "list" => {
            let mut stmt = db
                .prepare("SELECT id,name FROM records WHERE kind=?1 AND owner=?2 ORDER BY (SELECT position FROM opened WHERE id=records.id) DESC,rev DESC")
                .map_err(err)?;
            let rows = stmt
                .query_map(params![kind, id], |r| {
                    Ok(json!({"id":r.get::<_,String>(0)?,"name":r.get::<_,String>(1)?}))
                })
                .map_err(err)?;
            Ok(Value::Array(
                rows.collect::<rusqlite::Result<Vec<_>>>().map_err(err)?,
            ))
        }
        "read" | "backup" => {
            let row:Option<(Option<Vec<u8>>,i64)>=db.query_row("SELECT CASE WHEN ?3='backup' THEN previous ELSE body END,rev FROM records WHERE kind=?1 AND id=?2",params![kind,id,op],|r|Ok((r.get(0)?,r.get(1)?))).optional().map_err(err)?;
            if let Some((Some(bytes), rev)) = row {
                let data = if blob {
                    Value::String(STANDARD.encode(bytes))
                } else {
                    serde_json::from_slice(&bytes).map_err(err)?
                };
                Ok(json!({"data":data,"revision":rev}))
            } else {
                Ok(Value::Null)
            }
        }
        "write" => {
            let body = if blob {
                STANDARD
                    .decode(arg["data"].as_str().ok_or("Invalid asset")?)
                    .map_err(err)?
            } else {
                serde_json::to_vec(&arg["data"]).map_err(err)?
            };
            if body.len() > 8_000_000 {
                return Err("Record exceeds 8 MB".into());
            }
            let name = arg["name"].as_str().unwrap_or("");
            let owner = arg["owner"].as_str().unwrap_or("");
            let tx = db
                .transaction_with_behavior(rusqlite::TransactionBehavior::Immediate)
                .map_err(err)?;
            let old: Option<i64> = tx
                .query_row(
                    "SELECT rev FROM records WHERE kind=?1 AND id=?2",
                    params![kind, id],
                    |r| r.get(0),
                )
                .optional()
                .map_err(err)?;
            if kind == "designs" && old != arg["revision"].as_i64() {
                return Err("Changed in another window. Save as a copy.".into());
            }
            if kind == "designs" {
                tx.execute("INSERT OR REPLACE INTO opened(id,position) VALUES(?1,(SELECT coalesce(max(position),0)+1 FROM opened))",[id]).map_err(err)?;
            }
            if kind == "designs" && old.is_some() {
                let current: Vec<u8> = tx
                    .query_row(
                        "SELECT body FROM records WHERE kind=?1 AND id=?2",
                        params![kind, id],
                        |r| r.get(0),
                    )
                    .map_err(err)?;
                if current == body {
                    tx.commit().map_err(err)?;
                    return Ok(json!(old));
                }
            }
            if kind == "snapshots" && old.is_some() {
                return Err("Snapshot already exists".into());
            }
            let rev: i64 = tx
                .query_row("SELECT coalesce(max(rev),0)+1 FROM records", [], |r| {
                    r.get(0)
                })
                .map_err(err)?;
            tx.execute("INSERT INTO records(kind,id,owner,name,rev,body) VALUES(?1,?2,?3,?4,?5,?6)
 ON CONFLICT(kind,id) DO UPDATE SET body=excluded.body,previous=CASE WHEN records.kind='designs' THEN records.body END,rev=excluded.rev,name=excluded.name",params![kind,id,owner,name,rev,body]).map_err(err)?;
            tx.commit().map_err(err)?;
            Ok(json!(rev))
        }
        _ => Err("Unknown storage operation".into()),
    }
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn sqlite_round_trip() {
        let dir = tempfile::tempdir().unwrap();
        let path = dir.path().join("store.sqlite");
        let db = open(&path).unwrap();
        let first = json!({"name":"دار","data":{"demo":1}});
        let rev = handle(&db, "write", "designs", "1", first.clone()).unwrap();
        assert!(handle(&db, "write", "designs", "1", first).is_err());
        handle(
            &db,
            "write",
            "designs",
            "1",
            json!({"name":"B","data":{"demo":2},"revision":rev}),
        )
        .unwrap();
        handle(&db, "write", "models", "2", json!({"data":"YWJj"})).unwrap();
        handle(
            &db,
            "write",
            "snapshots",
            "s",
            json!({"owner":"1","data":{"demo":1}}),
        )
        .unwrap();
        drop(db);
        let db = open(&path).unwrap();
        assert_eq!(
            handle(&db, "read", "designs", "1", Value::Null).unwrap()["data"]["demo"],
            2
        );
        assert_eq!(
            handle(&db, "backup", "designs", "1", Value::Null).unwrap()["data"]["demo"],
            1
        );
        assert_eq!(
            handle(&db, "read", "models", "2", Value::Null).unwrap()["data"],
            "YWJj"
        );
        assert_eq!(
            handle(&db, "list", "snapshots", "1", Value::Null).unwrap()[0]["id"],
            "s"
        );
        drop(db);
        std::fs::remove_file(path).unwrap();
    }
}
